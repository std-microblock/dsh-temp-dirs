/** Filesystem primitives: size scans that never follow links, volume listing, and worktree-aware removal. */
import { constants } from 'node:fs'
import { access, lstat, opendir, readFile, rm, statfs } from 'node:fs/promises'
import { homedir, platform, tmpdir } from 'node:os'
import { dirname, isAbsolute, join, parse, resolve, sep } from 'node:path'

/** Size and recency of one directory tree. */
export interface TreeMetrics {
  bytes: number
  files: number
  /** Newest mtime seen anywhere in the tree (the directory itself included), epoch ms. */
  newest: number
}

/** Small counting semaphore so a huge tree does not exhaust file handles. */
class Limiter {
  private active = 0
  private readonly queue: (() => void)[] = []
  private readonly max: number
  constructor(max: number) { this.max = max }
  async run<T>(job: () => Promise<T>): Promise<T> {
    if (this.active >= this.max) await new Promise<void>(resolveSlot => { this.queue.push(resolveSlot) })
    this.active++
    try {
      return await job()
    } finally {
      this.active--
      this.queue.shift()?.()
    }
  }
}

/**
 * Measure a tree with lstat; symlinks and junctions count as entries but are never followed, so a worktree or a
 * link to a large directory elsewhere is not measured twice. Hard links are counted once per name.
 * @param root - directory to measure.
 * @param signal - aborts the walk.
 * @returns totals; unreadable entries are skipped.
 */
export async function measureTree(root: string, signal?: AbortSignal): Promise<TreeMetrics> {
  const metrics: TreeMetrics = { bytes: 0, files: 0, newest: 0 }
  const limiter = new Limiter(16)
  const now = Date.now()
  const note = (mtime: number) => { if (mtime <= now && mtime > metrics.newest) metrics.newest = mtime }
  const walk = async (dir: string): Promise<void> => {
    signal?.throwIfAborted()
    const children: string[] = []
    await limiter.run(async () => {
      let handle
      try { handle = await opendir(dir, { bufferSize: 256 }) } catch { return }
      try {
        for await (const entry of handle) {
          const full = join(dir, entry.name)
          if (entry.isDirectory()) { children.push(full); continue }
          try {
            const info = await lstat(full)
            metrics.files++
            metrics.bytes += info.size
            note(info.mtimeMs)
          } catch { /* vanished or unreadable */ }
        }
      } catch { /* directory vanished mid-read */ }
    })
    await Promise.all(children.map(async (child) => {
      try { note((await lstat(child)).mtimeMs) } catch { return }
      await walk(child)
    }))
  }
  try { note((await lstat(root)).mtimeMs) } catch { return metrics }
  await walk(root)
  return metrics
}

/**
 * Nearest existing ancestor, so statfs works for a root that is not created yet.
 * @param path - absolute path.
 * @returns an existing directory on the same volume.
 */
async function existingAncestor(path: string): Promise<string> {
  let current = resolve(path)
  for (;;) {
    try { await access(current, constants.F_OK); return current } catch { /* climb */ }
    const parent = dirname(current)
    if (parent === current) return current
    current = parent
  }
}

/**
 * Free and total bytes of the volume holding a path.
 * @param path - any path on the volume.
 * @returns sizes, or -1 for each when unknown.
 */
export async function volumeSpace(path: string): Promise<{ free: number; total: number }> {
  try {
    const info = await statfs(await existingAncestor(path))
    return { free: info.bavail * info.bsize, total: info.blocks * info.bsize }
  } catch {
    return { free: -1, total: -1 }
  }
}

/**
 * Short volume label for a path: `D:` on Windows, the path root elsewhere.
 * @param path - absolute path.
 * @returns label.
 */
export function volumeLabel(path: string): string {
  const root = parse(resolve(path)).root
  return platform() === 'win32' ? root.replace(/[\\/]+$/, '').toUpperCase() : root
}

/**
 * Default root: the OS temp directory's `dsh-temp` child.
 * @returns absolute path.
 */
export function defaultRoot(): string {
  return join(tmpdir(), 'dsh-temp')
}

/**
 * Root suggested for one mount: the system drive keeps the OS temp location, other drives use `<mount>dsh-temp`.
 * @param mount - drive root or mount point.
 * @returns absolute path.
 */
export function suggestedRoot(mount: string): string {
  const fallback = defaultRoot()
  if (sameVolume(mount, fallback)) return fallback
  return join(mount, 'dsh-temp')
}

/**
 * Whether two paths are on the same drive letter (Windows) or share a root (elsewhere; approximate).
 * @param a - first path.
 * @param b - second path.
 * @returns true when they share a volume label.
 */
export function sameVolume(a: string, b: string): boolean {
  return volumeLabel(a) === volumeLabel(b)
}

/**
 * Mounted volumes worth offering as roots.
 * @returns drives with sizes.
 */
export async function listDrives(): Promise<{ mount: string; free: number; total: number; suggested: string }[]> {
  const mounts: string[] = []
  if (platform() === 'win32') {
    for (let code = 65; code <= 90; code++) mounts.push(`${String.fromCharCode(code)}:\\`)
  } else {
    mounts.push('/', homedir())
    for (const base of ['/mnt', '/media', '/Volumes']) {
      try {
        const handle = await opendir(base)
        for await (const entry of handle) if (entry.isDirectory()) mounts.push(join(base, entry.name))
      } catch { /* absent */ }
    }
  }
  const rows = await Promise.all(mounts.map(async (mount) => {
    try {
      const info = await statfs(mount)
      const total = info.blocks * info.bsize
      if (total <= 0) return undefined
      return { mount, free: info.bavail * info.bsize, total, suggested: suggestedRoot(mount) }
    } catch {
      return undefined
    }
  }))
  return rows.filter(row => row !== undefined)
}

/**
 * Git administrative directories of worktrees checked out at `dir` or one level below it. Removing a worktree
 * checkout without its admin entry leaves `git worktree list` showing a stale entry, so removal deletes both.
 * @param dir - managed directory.
 * @returns absolute admin directories inside some repository's `.git/worktrees/`.
 */
export async function worktreeAdmins(dir: string): Promise<string[]> {
  const candidates = [join(dir, '.git')]
  try {
    const handle = await opendir(dir)
    for await (const entry of handle) if (entry.isDirectory() && !entry.name.startsWith('.')) candidates.push(join(dir, entry.name, '.git'))
  } catch { return [] }
  const admins: string[] = []
  for (const file of candidates) {
    try {
      const info = await lstat(file)
      if (!info.isFile() || info.size > 4096) continue
      const match = /^gitdir:\s*(.+?)\s*$/m.exec(await readFile(file, 'utf8'))
      if (match?.[1] === undefined) continue
      const admin = isAbsolute(match[1]) ? resolve(match[1]) : resolve(dirname(file), match[1])
      if (admin.split(/[\\/]/).includes('worktrees')) admins.push(admin)
    } catch { /* not a worktree */ }
  }
  return admins
}

/**
 * Delete a managed directory and the admin entries of worktrees inside it.
 * @param dir - directory to delete.
 * @returns when deleted; rejects with the first failure.
 */
export async function removeTree(dir: string): Promise<void> {
  const admins = await worktreeAdmins(dir)
  await rm(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
  for (const admin of admins) {
    // Only an entry under `<repo>/.git/worktrees/<name>` is removed; anything else stays.
    const parts = admin.split(/[\\/]/)
    const at = parts.lastIndexOf('worktrees')
    if (at < 1 || at !== parts.length - 2 || !parts[at - 1]?.endsWith('.git')) continue
    await rm(admin, { recursive: true, force: true, maxRetries: 2 }).catch(() => undefined)
  }
}

/**
 * Normalize for comparisons: resolved, no trailing separator, case-folded on Windows.
 * @param path - any path.
 * @returns comparison key.
 */
export function pathKey(path: string): string {
  let value = resolve(path)
  if (value.length > parse(value).root.length && value.endsWith(sep)) value = value.slice(0, -1)
  return platform() === 'win32' ? value.toLowerCase() : value
}
