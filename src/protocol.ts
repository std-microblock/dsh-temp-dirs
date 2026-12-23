/**
 * Wire protocol shared by the Host RPC routes and the browser page. Types only
 * plus constant names, so the client bundle stays free of Node imports.
 */

/** Connection owns authentication, correlation, transport, and cancellation. */
export const CHANNEL = '/api'

/** RPC endpoint names. */
export const METHODS = {
  state: 'temp-dirs/state',
  rescan: 'temp-dirs/rescan',
  remove: 'temp-dirs/remove',
  clean: 'temp-dirs/clean',
  pin: 'temp-dirs/pin',
  config: 'temp-dirs/config',
  create: 'temp-dirs/create',
} as const

/** User-editable settings, mirrored in the plugin Config. */
export interface TempSettings {
  /** Absolute root directories; the first one is the default. */
  readonly roots: readonly string[]
  /** Total size limit across every root, in GiB; 0 disables the size limit. */
  readonly maxTotalGB: number
  /** Directories unused for this many days are removed; 0 disables the age limit. */
  readonly maxIdleDays: number
  /** Whether periodic scans also clean. */
  readonly autoClean: boolean
  /** Directories used within this many minutes are never auto-cleaned. */
  readonly protectMinutes: number
}

/** One managed directory as listed to the page. */
export interface TempDirRow {
  /** Absolute path. */
  readonly path: string
  /** Directory name. */
  readonly name: string
  /** Root containing it. */
  readonly root: string
  /** Purpose given at creation, when known. */
  readonly purpose?: string | undefined
  /** Session that created it, when known. */
  readonly sessionId?: string | undefined
  readonly createdAt: number
  /** max(recorded use, newest modification inside), epoch ms. */
  readonly lastUsedAt: number
  /** Bytes; -1 before the first scan finished. */
  readonly bytes: number
  readonly files: number
  readonly pinned: boolean
  /** Whether it is inside the protection window. */
  readonly protected: boolean
  /** Whether the directory is (or contains) a git worktree checkout. */
  readonly worktree: boolean
}

/** One configured root and the volume it lives on. */
export interface RootRow {
  readonly path: string
  readonly exists: boolean
  /** Volume free bytes, or -1 when unknown. */
  readonly free: number
  /** Volume total bytes, or -1 when unknown. */
  readonly total: number
  /** Bytes used by managed directories in this root. */
  readonly used: number
  readonly count: number
  /** Volume label such as `D:` or `/`. */
  readonly volume: string
  readonly error?: string | undefined
}

/** A mounted volume the user may place a root on. */
export interface DriveRow {
  /** `D:\` on Windows, a mount point elsewhere. */
  readonly mount: string
  readonly free: number
  readonly total: number
  /** Root path suggested for this drive. */
  readonly suggested: string
}

/** Outcome of the latest cleanup. */
export interface CleanReport {
  readonly at: number
  readonly reason: 'auto' | 'manual-lru' | 'manual-all' | 'manual-idle' | 'remove'
  readonly removed: number
  readonly freedBytes: number
  readonly failed: readonly { readonly path: string; readonly message: string }[]
}

/** Complete page state. */
export interface StateResponse {
  readonly settings: TempSettings
  readonly roots: readonly RootRow[]
  readonly drives: readonly DriveRow[]
  readonly dirs: readonly TempDirRow[]
  readonly totalBytes: number
  readonly scanning: boolean
  readonly lastScanAt: number | undefined
  readonly lastClean: CleanReport | undefined
  readonly platform: string
}

/** Payloads. */
export interface RemoveRequest { readonly paths: readonly string[] }
export interface CleanRequest { readonly mode: 'lru' | 'idle' | 'all' }
export interface PinRequest { readonly path: string; readonly pinned: boolean }
export interface ConfigRequest { readonly patch: Partial<TempSettings> }
export interface CreateRequest { readonly root?: string; readonly purpose?: string }

/** Result of a mutating call that also returns fresh state. */
export interface MutationResponse {
  readonly state: StateResponse
  readonly report?: CleanReport | undefined
  readonly created?: string | undefined
}
