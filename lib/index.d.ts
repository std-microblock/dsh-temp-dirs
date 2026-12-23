import z from "@deepseek-ai/schemastery";
import { Context, Volatile } from "@deepseek-ai/cordis";

//#region src/protocol.d.ts
/**
 * Wire protocol shared by the Host RPC routes and the browser page. Types only
 * plus constant names, so the client bundle stays free of Node imports.
 */
/** Connection owns authentication, correlation, transport, and cancellation. */
declare const CHANNEL = "/api";
/** RPC endpoint names. */
declare const METHODS: {
  readonly state: "temp-dirs/state";
  readonly rescan: "temp-dirs/rescan";
  readonly remove: "temp-dirs/remove";
  readonly clean: "temp-dirs/clean";
  readonly pin: "temp-dirs/pin";
  readonly config: "temp-dirs/config";
  readonly create: "temp-dirs/create";
};
/** User-editable settings, mirrored in the plugin Config. */
interface TempSettings {
  /** Absolute root directories; the first one is the default. */
  readonly roots: readonly string[];
  /** Total size limit across every root, in GiB; 0 disables the size limit. */
  readonly maxTotalGB: number;
  /** Directories unused for this many days are removed; 0 disables the age limit. */
  readonly maxIdleDays: number;
  /** Whether periodic scans also clean. */
  readonly autoClean: boolean;
  /** Directories used within this many minutes are never auto-cleaned. */
  readonly protectMinutes: number;
}
/** One managed directory as listed to the page. */
interface TempDirRow {
  /** Absolute path. */
  readonly path: string;
  /** Directory name. */
  readonly name: string;
  /** Root containing it. */
  readonly root: string;
  /** Purpose given at creation, when known. */
  readonly purpose?: string | undefined;
  /** Session that created it, when known. */
  readonly sessionId?: string | undefined;
  readonly createdAt: number;
  /** max(recorded use, newest modification inside), epoch ms. */
  readonly lastUsedAt: number;
  /** Bytes; -1 before the first scan finished. */
  readonly bytes: number;
  readonly files: number;
  readonly pinned: boolean;
  /** Whether it is inside the protection window. */
  readonly protected: boolean;
  /** Whether the directory is (or contains) a git worktree checkout. */
  readonly worktree: boolean;
}
/** One configured root and the volume it lives on. */
interface RootRow {
  readonly path: string;
  readonly exists: boolean;
  /** Volume free bytes, or -1 when unknown. */
  readonly free: number;
  /** Volume total bytes, or -1 when unknown. */
  readonly total: number;
  /** Bytes used by managed directories in this root. */
  readonly used: number;
  readonly count: number;
  /** Volume label such as `D:` or `/`. */
  readonly volume: string;
  readonly error?: string | undefined;
}
/** A mounted volume the user may place a root on. */
interface DriveRow {
  /** `D:\` on Windows, a mount point elsewhere. */
  readonly mount: string;
  readonly free: number;
  readonly total: number;
  /** Root path suggested for this drive. */
  readonly suggested: string;
}
/** Outcome of the latest cleanup. */
interface CleanReport {
  readonly at: number;
  readonly reason: 'auto' | 'manual-lru' | 'manual-all' | 'manual-idle' | 'remove';
  readonly removed: number;
  readonly freedBytes: number;
  readonly failed: readonly {
    readonly path: string;
    readonly message: string;
  }[];
}
/** Complete page state. */
interface StateResponse {
  readonly settings: TempSettings;
  readonly roots: readonly RootRow[];
  readonly drives: readonly DriveRow[];
  readonly dirs: readonly TempDirRow[];
  readonly totalBytes: number;
  readonly scanning: boolean;
  readonly lastScanAt: number | undefined;
  readonly lastClean: CleanReport | undefined;
  readonly platform: string;
}
/** Payloads. */
interface RemoveRequest {
  readonly paths: readonly string[];
}
interface CleanRequest {
  readonly mode: 'lru' | 'idle' | 'all';
}
interface PinRequest {
  readonly path: string;
  readonly pinned: boolean;
}
interface ConfigRequest {
  readonly patch: Partial<TempSettings>;
}
interface CreateRequest {
  readonly root?: string;
  readonly purpose?: string;
}
/** Result of a mutating call that also returns fresh state. */
interface MutationResponse {
  readonly state: StateResponse;
  readonly report?: CleanReport | undefined;
  readonly created?: string | undefined;
}
//#endregion
//#region src/index.d.ts
/** Plugin configuration; every user-facing field is live-editable from the panel. */
interface Config {
  roots: Volatile<string[]>;
  maxTotalGB: Volatile<number>;
  maxIdleDays: Volatile<number>;
  autoClean: Volatile<boolean>;
  protectMinutes: Volatile<number>;
  scanIntervalMinutes: number;
}
/** Validated configuration. */
declare const Config: z<Schemastery.ObjectS<NoInfer<{
  roots: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
  maxTotalGB: z<number, number, "volatile-defined">;
  maxIdleDays: z<number, number, "volatile-defined">;
  autoClean: z<boolean, boolean, "volatile-defined">;
  protectMinutes: z<number, number, "volatile-defined">;
  scanIntervalMinutes: z<number, number, "defined">;
}>>, Schemastery.ObjectT<NoInfer<{
  roots: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
  maxTotalGB: z<number, number, "volatile-defined">;
  maxIdleDays: z<number, number, "volatile-defined">;
  autoClean: z<boolean, boolean, "volatile-defined">;
  protectMinutes: z<number, number, "volatile-defined">;
  scanIntervalMinutes: z<number, number, "defined">;
}>>, "plain">;
/** Required services. */
declare const inject: string[];
/**
 * Register the tool, guidance, background scans, and panel routes.
 * @param ctx - plugin context.
 * @param config - validated configuration.
 */
declare function apply(ctx: Context, config: Config): void;
//#endregion
export { type CHANNEL, type CleanReport, type CleanRequest, Config, type ConfigRequest, type CreateRequest, type DriveRow, type METHODS, type MutationResponse, type PinRequest, type RemoveRequest, type RootRow, type StateResponse, type TempDirRow, type TempSettings, apply, inject };
//# sourceMappingURL=index.d.ts.map