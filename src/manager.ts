/**
 * Managed scratch directories: creation, a per-root usage index, periodic size scans, and LRU cleanup.
 * One instance per plugin activation; every mutation runs through one queue.
 */
import { randomBytes } from 'node:crypto'
import { mkdir, opendir, readFile, rename, writeFile } from 'node:fs/promises'
import { platform } from 'node:os'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import { listDrives, measureTree, pathKey, removeTree, volumeLabel, volumeSpace, worktreeAdmins } from './fsops.ts'
import type { CleanReport, DriveRow, RootRow, StateResponse, TempDirRow, TempSettings } from './protocol.ts'

const INDEX_FILE = '.dsh-temp-index.json'
const GIB = 1024 ** 3
const DAY = 86_400_000

interface IndexEntry {
  createdAt: number
  lastUsedAt: number
  purpose?: string | undefined
  sessionId?: string | undefined
  pinned?: boolean | undefined
}
interface RootIndex { version: 1; dirs: Record<string, IndexEntry> }
interface Measured { bytes: number; files: number; newest: number; worktree: boolean }

/** Log surface used by the manager. */
export interface ManagerLogger {
  warn(message: string): void
  info(message: string): void
}

/**
 * Slug for a directory name: lowercase ASCII words, Chinese and other letters kept, at most 40 chars.
 * @param purpose - free text.
 * @returns safe name fragment, possibly empty.
 */
function slug(purpose: string | undefined): string {
  return (purpose ?? '').normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '')
}

function stamp(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}-${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}`
}

/** Scratch directory manager. */
export class TempDirManager {
  private readonly indexes = new Map<string, RootIndex>()
  private readonly measured = new Map<string, Measured>()
  private dirsByRoot = new Map<string, string[]>()
  private queue: Promise<unknown> = Promise.resolve()
  private scanning = false
  private lastScanAt: number | undefined
  private lastClean: CleanReport | undefined
  private drivesCache: { at: number; rows: DriveRow[] } | undefined
  private readonly abort = new AbortController()

  private readonly settings: () => TempSettings
  private readonly logger: ManagerLogger

  constructor(settings: () => TempSettings, logger: ManagerLogger) {
    this.settings = settings
    this.logger = logger
  }

  /** Stop scans in flight. */
  dispose(): void { this.abort.abort(new Error('temp-dirs stopped')) }

  /** Configured roots, resolved and de-duplicated, in order. */
  roots(): string[] {
    const seen = new Set<string>()
    const roots: string[] = []
    for (const raw of this.settings().roots) {
      if (raw.trim() === '' || !isAbsolute(raw.trim())) continue
      const root = resolve(raw.trim())
      if (seen.has(pathKey(root))) continue
      seen.add(pathKey(root))
      roots.push(root)
    }
    return roots
  }

  private serial<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async index(root: string): Promise<RootIndex> {
    const key = pathKey(root)
    const cached = this.indexes.get(key)
    if (cached !== undefined) return cached
    let value: RootIndex = { version: 1, dirs: {} }
    try {
      const parsed = JSON.parse(await readFile(join(root, INDEX_FILE), 'utf8')) as Partial<RootIndex>
      if (parsed.version === 1 && parsed.dirs !== undefined && typeof parsed.dirs === 'object') value = { version: 1, dirs: parsed.dirs }
    } catch { /* first use or unreadable: start empty */ }
    this.indexes.set(key, value)
    return value
  }

  private async saveIndex(root: string): Promise<void> {
    const value = await this.index(root)
    await mkdir(root, { recursive: true })
    const target = join(root, INDEX_FILE)
    const temp = `${target}.${process.pid}.tmp`
    await writeFile(temp, JSON.stringify(value, null, 1))
    await rename(temp, target)
  }

  /**
   * Resolve a root selector: empty for the default, a configured root path, a drive letter (`D`, `D:`), or a path
   * inside a configured root's volume.
   * @param selector - model or user input.
   * @returns the configured root.
   */
  resolveRoot(selector: string | undefined): string {
    const roots = this.roots()
    if (roots.length === 0) throw new Error('No temp root is configured. Ask the user to add one in the Temp folders panel.')
    const value = selector?.trim() ?? ''
    if (value === '') return roots[0] as string
    const exact = roots.find(root => pathKey(root) === pathKey(value))
    if (exact !== undefined) return exact
    const letter = /^([a-z]):?[\\/]?$/i.exec(value)
    const label = letter !== null && platform() === 'win32' ? `${letter[1]!.toUpperCase()}:` : isAbsolute(value) ? volumeLabel(value) : undefined
    const onVolume = label === undefined ? undefined : roots.find(root => volumeLabel(root) === label)
    if (onVolume !== undefined) return onVolume
    throw new Error(`No temp root on ${JSON.stringify(value)}. Configured roots: ${roots.map(root => `${root} (${volumeLabel(root)})`).join(', ')}`)
  }

  /**
   * Create a fresh directory.
   * @param options.root - root selector; see {@link resolveRoot}.
   * @param options.purpose - short description used in the name.
   * @param options.sessionId - creating Session.
   * @returns absolute path.
   */
  create(options: { root?: string | undefined; purpose?: string | undefined; sessionId?: string | undefined }): Promise<string> {
    return this.serial(async () => {
      const root = this.resolveRoot(options.root)
      await mkdir(root, { recursive: true })
      const name = [stamp(new Date()), slug(options.purpose), randomBytes(2).toString('hex')].filter(part => part !== '').join('-')
      const path = join(root, name)
      await mkdir(path)
      const now = Date.now()
      const index = await this.index(root)
      index.dirs[name] = {
        createdAt: now, lastUsedAt: now,
        ...options.purpose?.trim() ? { purpose: options.purpose.trim().slice(0, 200) } : {},
        ...options.sessionId === undefined ? {} : { sessionId: options.sessionId },
      }
      await this.saveIndex(root)
      this.measured.set(pathKey(path), { bytes: 0, files: 0, newest: now, worktree: false })
      const list = this.dirsByRoot.get(pathKey(root)) ?? []
      list.push(path)
      this.dirsByRoot.set(pathKey(root), list)
      return path
    })
  }

  /**
   * Locate a managed directory: a direct child of a configured root.
   * @param path - absolute path, possibly inside the directory.
   * @returns the root and the directory, or undefined.
   */
  locate(path: string): { root: string; dir: string; name: string } | undefined {
    if (!isAbsolute(path)) return undefined
    const target = resolve(path)
    for (const root of this.roots()) {
      const rootKey = pathKey(root)
      let probe = target
      while (pathKey(dirname(probe)) !== pathKey(probe)) {
        if (pathKey(dirname(probe)) === rootKey) return { root, dir: probe, name: basename(probe) }
        probe = dirname(probe)
      }
    }
    return undefined
  }

  /**
   * Record a use, which moves the directory to the back of the LRU order.
   * @param path - path inside a managed directory.
   * @returns whether it was managed.
   */
  touch(path: string): Promise<boolean> {
    return this.serial(async () => {
      const found = this.locate(path)
      if (found === undefined) return false
      const index = await this.index(found.root)
      const entry = index.dirs[found.name] ?? { createdAt: Date.now(), lastUsedAt: Date.now() }
      entry.lastUsedAt = Date.now()
      index.dirs[found.name] = entry
      await this.saveIndex(found.root)
      return true
    })
  }

  /**
   * Pin or unpin; pinned directories are never cleaned automatically or by bulk cleanup.
   * @param path - managed directory.
   * @param pinned - new state.
   */
  setPinned(path: string, pinned: boolean): Promise<void> {
    return this.serial(async () => {
      const found = this.locate(path)
      if (found === undefined) throw new Error(`${path} is not a managed temp directory`)
      const index = await this.index(found.root)
      const now = Date.now()
      const entry = index.dirs[found.name] ?? { createdAt: now, lastUsedAt: this.measured.get(pathKey(found.dir))?.newest ?? now }
      entry.pinned = pinned || undefined
      index.dirs[found.name] = entry
      await this.saveIndex(found.root)
    })
  }

  /** Rebuild the directory list and sizes, then auto-clean when enabled. */
  scan(options: { autoClean?: boolean } = {}): Promise<void> {
    return this.serial(async () => {
      this.scanning = true
      try {
        await this.scanNow()
        if (options.autoClean ?? this.settings().autoClean) {
          const report = await this.cleanNow('auto')
          if (report.removed > 0 || report.failed.length > 0) this.lastClean = report
        }
      } finally {
        this.scanning = false
      }
    })
  }

  private async scanNow(): Promise<void> {
    const next = new Map<string, string[]>()
    const live = new Set<string>()
    for (const root of this.roots()) {
      const dirs: string[] = []
      try {
        const handle = await opendir(root)
        for await (const entry of handle) if (entry.isDirectory()) dirs.push(join(root, entry.name))
      } catch { /* root missing: nothing to list */ }
      next.set(pathKey(root), dirs)
      const index = await this.index(root)
      let changed = false
      for (const name of Object.keys(index.dirs)) {
        if (!dirs.some(dir => basename(dir) === name)) { delete index.dirs[name]; changed = true }
      }
      if (changed) await this.saveIndex(root).catch((error: unknown) => { this.logger.warn(`temp-dirs: index save failed: ${String(error)}`) })
      for (const dir of dirs) {
        this.abort.signal.throwIfAborted()
        const metrics = await measureTree(dir, this.abort.signal)
        const worktree = (await worktreeAdmins(dir)).length > 0
        this.measured.set(pathKey(dir), { ...metrics, worktree })
        live.add(pathKey(dir))
      }
    }
    for (const key of [...this.measured.keys()]) if (!live.has(key)) this.measured.delete(key)
    this.dirsByRoot = next
    this.lastScanAt = Date.now()
  }

  private async rows(): Promise<TempDirRow[]> {
    const now = Date.now()
    const protectMs = this.settings().protectMinutes * 60_000
    const rows: TempDirRow[] = []
    for (const root of this.roots()) {
      const index = await this.index(root)
      for (const dir of this.dirsByRoot.get(pathKey(root)) ?? []) {
        const name = basename(dir)
        const entry = index.dirs[name]
        const metrics = this.measured.get(pathKey(dir))
        const lastUsedAt = Math.max(entry?.lastUsedAt ?? 0, metrics?.newest ?? 0, entry?.createdAt ?? 0)
        rows.push({
          path: dir, name, root,
          purpose: entry?.purpose, sessionId: entry?.sessionId,
          createdAt: entry?.createdAt ?? metrics?.newest ?? 0,
          lastUsedAt,
          bytes: metrics?.bytes ?? -1, files: metrics?.files ?? 0,
          pinned: entry?.pinned === true,
          protected: now - lastUsedAt < protectMs,
          worktree: metrics?.worktree ?? false,
        })
      }
    }
    return rows
  }

  /**
   * Run a cleanup pass now.
   * @param mode - `lru`: oldest-used first until under the size limit; `idle`: past the idle limit; `all`: every
   * unpinned directory; `auto`: idle then lru, both skipping protected directories.
   * @returns what was removed.
   */
  clean(mode: 'lru' | 'idle' | 'all'): Promise<CleanReport> {
    return this.serial(async () => {
      const report = await this.cleanNow(mode)
      this.lastClean = report
      return report
    })
  }

  private async cleanNow(mode: 'auto' | 'lru' | 'idle' | 'all'): Promise<CleanReport> {
    const settings = this.settings()
    const now = Date.now()
    const rows = (await this.rows()).filter(row => !row.pinned && (mode === 'all' || !row.protected))
    const victims = new Set<TempDirRow>()
    if (mode === 'all') for (const row of rows) victims.add(row)
    if ((mode === 'idle' || mode === 'auto') && settings.maxIdleDays > 0) {
      for (const row of rows) if (now - row.lastUsedAt > settings.maxIdleDays * DAY) victims.add(row)
    }
    if ((mode === 'lru' || mode === 'auto') && settings.maxTotalGB > 0) {
      const limit = settings.maxTotalGB * GIB
      let total = (await this.rows()).reduce((sum, row) => sum + Math.max(0, row.bytes), 0)
      for (const row of victims) total -= Math.max(0, row.bytes)
      for (const row of rows.toSorted((a, b) => a.lastUsedAt - b.lastUsedAt)) {
        if (total <= limit) break
        if (victims.has(row)) continue
        victims.add(row)
        total -= Math.max(0, row.bytes)
      }
    }
    const reason = mode === 'auto' ? 'auto' : mode === 'lru' ? 'manual-lru' : mode === 'idle' ? 'manual-idle' : 'manual-all'
    return this.removeRows([...victims], reason)
  }

  /**
   * Remove specific managed directories, pinned ones included.
   * @param paths - managed directories.
   * @returns what was removed.
   */
  remove(paths: readonly string[]): Promise<CleanReport> {
    return this.serial(async () => {
      const rows = await this.rows()
      const failed: { path: string; message: string }[] = []
      const targets: TempDirRow[] = []
      for (const path of paths) {
        const found = this.locate(path)
        const row = found === undefined ? undefined : rows.find(item => pathKey(item.path) === pathKey(found.dir))
        if (row === undefined) failed.push({ path, message: 'not a managed temp directory' })
        else if (!targets.includes(row)) targets.push(row)
      }
      const report = await this.removeRows(targets, 'remove')
      const merged: CleanReport = { ...report, failed: [...failed, ...report.failed] }
      this.lastClean = merged
      return merged
    })
  }

  private async removeRows(rows: readonly TempDirRow[], reason: CleanReport['reason']): Promise<CleanReport> {
    let removed = 0
    let freedBytes = 0
    const failed: { path: string; message: string }[] = []
    const touchedRoots = new Set<string>()
    for (const row of rows) {
      try {
        await removeTree(row.path)
        removed++
        freedBytes += Math.max(0, row.bytes)
        this.measured.delete(pathKey(row.path))
        const list = this.dirsByRoot.get(pathKey(row.root))
        if (list !== undefined) this.dirsByRoot.set(pathKey(row.root), list.filter(dir => pathKey(dir) !== pathKey(row.path)))
        delete (await this.index(row.root)).dirs[row.name]
        touchedRoots.add(row.root)
      } catch (error: unknown) {
        // A file held open (common on Windows) leaves part of the tree; the next scan measures what remains.
        failed.push({ path: row.path, message: error instanceof Error ? error.message : String(error) })
      }
    }
    for (const root of touchedRoots) await this.saveIndex(root).catch(() => undefined)
    if (removed > 0) this.logger.info(`temp-dirs: ${reason} removed ${removed} director${removed === 1 ? 'y' : 'ies'}, freed ${freedBytes} bytes`)
    return { at: Date.now(), reason, removed, freedBytes, failed }
  }

  private async drives(): Promise<DriveRow[]> {
    if (this.drivesCache !== undefined && Date.now() - this.drivesCache.at < 30_000) return this.drivesCache.rows
    const rows = await listDrives()
    this.drivesCache = { at: Date.now(), rows }
    return rows
  }

  /** @returns complete page state. */
  async state(): Promise<StateResponse> {
    // Opening the panel refreshes stale sizes in the background; the page polls quickly while `scanning`.
    if (!this.scanning && (this.lastScanAt === undefined || Date.now() - this.lastScanAt > 60_000)) {
      this.scanning = true
      void this.scan({ autoClean: false }).catch((error: unknown) => { this.logger.warn(`temp-dirs: scan failed: ${String(error)}`) })
    }
    const dirs = await this.rows()
    const roots: RootRow[] = await Promise.all(this.roots().map(async (root) => {
      const space = await volumeSpace(root)
      const mine = dirs.filter(row => pathKey(row.root) === pathKey(root))
      let exists = true
      try { await (await opendir(root)).close() } catch { exists = false }
      return {
        path: root, exists, ...space, volume: volumeLabel(root),
        used: mine.reduce((sum, row) => sum + Math.max(0, row.bytes), 0), count: mine.length,
      }
    }))
    return {
      settings: { ...this.settings(), roots: this.roots() },
      roots, drives: await this.drives(),
      dirs: dirs.toSorted((a, b) => b.lastUsedAt - a.lastUsedAt),
      totalBytes: dirs.reduce((sum, row) => sum + Math.max(0, row.bytes), 0),
      scanning: this.scanning, lastScanAt: this.lastScanAt, lastClean: this.lastClean,
      platform: platform(),
    }
  }

  /**
   * Directories created by one Session, newest first.
   * @param sessionId - Session.
   * @returns rows.
   */
  async sessionDirs(sessionId: string): Promise<TempDirRow[]> {
    return (await this.rows()).filter(row => row.sessionId === sessionId).toSorted((a, b) => b.lastUsedAt - a.lastUsedAt)
  }
}
