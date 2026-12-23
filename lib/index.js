import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { clientRequestSchema, transportError } from "@deepseek-ai/dsh-client-connection";
import { z as z$1 } from "zod";
import { constants } from "node:fs";
import { access, lstat, mkdir, opendir, readFile, rename, rm, statfs, writeFile } from "node:fs/promises";
import { homedir, platform, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, parse, resolve, sep } from "node:path";
import { randomBytes } from "node:crypto";
//#region src/fsops.ts
/** Filesystem primitives: size scans that never follow links, volume listing, and worktree-aware removal. */
/** Small counting semaphore so a huge tree does not exhaust file handles. */
var Limiter = class {
	active = 0;
	queue = [];
	max;
	constructor(max) {
		this.max = max;
	}
	async run(job) {
		if (this.active >= this.max) await new Promise((resolveSlot) => {
			this.queue.push(resolveSlot);
		});
		this.active++;
		try {
			return await job();
		} finally {
			this.active--;
			this.queue.shift()?.();
		}
	}
};
/**
* Measure a tree with lstat; symlinks and junctions count as entries but are never followed, so a worktree or a
* link to a large directory elsewhere is not measured twice. Hard links are counted once per name.
* @param root - directory to measure.
* @param signal - aborts the walk.
* @returns totals; unreadable entries are skipped.
*/
async function measureTree(root, signal) {
	const metrics = {
		bytes: 0,
		files: 0,
		newest: 0
	};
	const limiter = new Limiter(16);
	const now = Date.now();
	const note = (mtime) => {
		if (mtime <= now && mtime > metrics.newest) metrics.newest = mtime;
	};
	const walk = async (dir) => {
		signal?.throwIfAborted();
		const children = [];
		await limiter.run(async () => {
			let handle;
			try {
				handle = await opendir(dir, { bufferSize: 256 });
			} catch {
				return;
			}
			try {
				for await (const entry of handle) {
					const full = join(dir, entry.name);
					if (entry.isDirectory()) {
						children.push(full);
						continue;
					}
					try {
						const info = await lstat(full);
						metrics.files++;
						metrics.bytes += info.size;
						note(info.mtimeMs);
					} catch {}
				}
			} catch {}
		});
		await Promise.all(children.map(async (child) => {
			try {
				note((await lstat(child)).mtimeMs);
			} catch {
				return;
			}
			await walk(child);
		}));
	};
	try {
		note((await lstat(root)).mtimeMs);
	} catch {
		return metrics;
	}
	await walk(root);
	return metrics;
}
/**
* Nearest existing ancestor, so statfs works for a root that is not created yet.
* @param path - absolute path.
* @returns an existing directory on the same volume.
*/
async function existingAncestor(path) {
	let current = resolve(path);
	for (;;) {
		try {
			await access(current, constants.F_OK);
			return current;
		} catch {}
		const parent = dirname(current);
		if (parent === current) return current;
		current = parent;
	}
}
/**
* Free and total bytes of the volume holding a path.
* @param path - any path on the volume.
* @returns sizes, or -1 for each when unknown.
*/
async function volumeSpace(path) {
	try {
		const info = await statfs(await existingAncestor(path));
		return {
			free: info.bavail * info.bsize,
			total: info.blocks * info.bsize
		};
	} catch {
		return {
			free: -1,
			total: -1
		};
	}
}
/**
* Short volume label for a path: `D:` on Windows, the path root elsewhere.
* @param path - absolute path.
* @returns label.
*/
function volumeLabel(path) {
	const root = parse(resolve(path)).root;
	return platform() === "win32" ? root.replace(/[\\/]+$/, "").toUpperCase() : root;
}
/**
* Default root: the OS temp directory's `dsh-temp` child.
* @returns absolute path.
*/
function defaultRoot() {
	return join(tmpdir(), "dsh-temp");
}
/**
* Root suggested for one mount: the system drive keeps the OS temp location, other drives use `<mount>dsh-temp`.
* @param mount - drive root or mount point.
* @returns absolute path.
*/
function suggestedRoot(mount) {
	const fallback = defaultRoot();
	if (sameVolume(mount, fallback)) return fallback;
	return join(mount, "dsh-temp");
}
/**
* Whether two paths are on the same drive letter (Windows) or share a root (elsewhere; approximate).
* @param a - first path.
* @param b - second path.
* @returns true when they share a volume label.
*/
function sameVolume(a, b) {
	return volumeLabel(a) === volumeLabel(b);
}
/**
* Mounted volumes worth offering as roots.
* @returns drives with sizes.
*/
async function listDrives() {
	const mounts = [];
	if (platform() === "win32") for (let code = 65; code <= 90; code++) mounts.push(`${String.fromCharCode(code)}:\\`);
	else {
		mounts.push("/", homedir());
		for (const base of [
			"/mnt",
			"/media",
			"/Volumes"
		]) try {
			const handle = await opendir(base);
			for await (const entry of handle) if (entry.isDirectory()) mounts.push(join(base, entry.name));
		} catch {}
	}
	return (await Promise.all(mounts.map(async (mount) => {
		try {
			const info = await statfs(mount);
			const total = info.blocks * info.bsize;
			if (total <= 0) return void 0;
			return {
				mount,
				free: info.bavail * info.bsize,
				total,
				suggested: suggestedRoot(mount)
			};
		} catch {
			return;
		}
	}))).filter((row) => row !== void 0);
}
/**
* Git administrative directories of worktrees checked out at `dir` or one level below it. Removing a worktree
* checkout without its admin entry leaves `git worktree list` showing a stale entry, so removal deletes both.
* @param dir - managed directory.
* @returns absolute admin directories inside some repository's `.git/worktrees/`.
*/
async function worktreeAdmins(dir) {
	const candidates = [join(dir, ".git")];
	try {
		const handle = await opendir(dir);
		for await (const entry of handle) if (entry.isDirectory() && !entry.name.startsWith(".")) candidates.push(join(dir, entry.name, ".git"));
	} catch {
		return [];
	}
	const admins = [];
	for (const file of candidates) try {
		const info = await lstat(file);
		if (!info.isFile() || info.size > 4096) continue;
		const match = /^gitdir:\s*(.+?)\s*$/m.exec(await readFile(file, "utf8"));
		if (match?.[1] === void 0) continue;
		const admin = isAbsolute(match[1]) ? resolve(match[1]) : resolve(dirname(file), match[1]);
		if (admin.split(/[\\/]/).includes("worktrees")) admins.push(admin);
	} catch {}
	return admins;
}
/**
* Delete a managed directory and the admin entries of worktrees inside it.
* @param dir - directory to delete.
* @returns when deleted; rejects with the first failure.
*/
async function removeTree(dir) {
	const admins = await worktreeAdmins(dir);
	await rm(dir, {
		recursive: true,
		force: true,
		maxRetries: 3,
		retryDelay: 200
	});
	for (const admin of admins) {
		const parts = admin.split(/[\\/]/);
		const at = parts.lastIndexOf("worktrees");
		if (at < 1 || at !== parts.length - 2 || !parts[at - 1]?.endsWith(".git")) continue;
		await rm(admin, {
			recursive: true,
			force: true,
			maxRetries: 2
		}).catch(() => void 0);
	}
}
/**
* Normalize for comparisons: resolved, no trailing separator, case-folded on Windows.
* @param path - any path.
* @returns comparison key.
*/
function pathKey(path) {
	let value = resolve(path);
	if (value.length > parse(value).root.length && value.endsWith(sep)) value = value.slice(0, -1);
	return platform() === "win32" ? value.toLowerCase() : value;
}
//#endregion
//#region src/manager.ts
/**
* Managed scratch directories: creation, a per-root usage index, periodic size scans, and LRU cleanup.
* One instance per plugin activation; every mutation runs through one queue.
*/
const INDEX_FILE = ".dsh-temp-index.json";
const GIB = 1024 ** 3;
const DAY = 864e5;
/**
* Slug for a directory name: lowercase ASCII words, Chinese and other letters kept, at most 40 chars.
* @param purpose - free text.
* @returns safe name fragment, possibly empty.
*/
function slug(purpose) {
	return (purpose ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
function stamp(at) {
	const two = (n) => String(n).padStart(2, "0");
	return `${at.getFullYear()}${two(at.getMonth() + 1)}${two(at.getDate())}-${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}`;
}
/** Scratch directory manager. */
var TempDirManager = class {
	indexes = /* @__PURE__ */ new Map();
	measured = /* @__PURE__ */ new Map();
	dirsByRoot = /* @__PURE__ */ new Map();
	queue = Promise.resolve();
	scanning = false;
	lastScanAt;
	lastClean;
	drivesCache;
	abort = new AbortController();
	settings;
	logger;
	constructor(settings, logger) {
		this.settings = settings;
		this.logger = logger;
	}
	/** Stop scans in flight. */
	dispose() {
		this.abort.abort(/* @__PURE__ */ new Error("temp-dirs stopped"));
	}
	/** Configured roots, resolved and de-duplicated, in order. */
	roots() {
		const seen = /* @__PURE__ */ new Set();
		const roots = [];
		for (const raw of this.settings().roots) {
			if (raw.trim() === "" || !isAbsolute(raw.trim())) continue;
			const root = resolve(raw.trim());
			if (seen.has(pathKey(root))) continue;
			seen.add(pathKey(root));
			roots.push(root);
		}
		return roots;
	}
	serial(job) {
		const run = this.queue.then(job, job);
		this.queue = run.catch(() => void 0);
		return run;
	}
	async index(root) {
		const key = pathKey(root);
		const cached = this.indexes.get(key);
		if (cached !== void 0) return cached;
		let value = {
			version: 1,
			dirs: {}
		};
		try {
			const parsed = JSON.parse(await readFile(join(root, INDEX_FILE), "utf8"));
			if (parsed.version === 1 && parsed.dirs !== void 0 && typeof parsed.dirs === "object") value = {
				version: 1,
				dirs: parsed.dirs
			};
		} catch {}
		this.indexes.set(key, value);
		return value;
	}
	async saveIndex(root) {
		const value = await this.index(root);
		await mkdir(root, { recursive: true });
		const target = join(root, INDEX_FILE);
		const temp = `${target}.${process.pid}.tmp`;
		await writeFile(temp, JSON.stringify(value, null, 1));
		await rename(temp, target);
	}
	/**
	* Resolve a root selector: empty for the default, a configured root path, a drive letter (`D`, `D:`), or a path
	* inside a configured root's volume.
	* @param selector - model or user input.
	* @returns the configured root.
	*/
	resolveRoot(selector) {
		const roots = this.roots();
		if (roots.length === 0) throw new Error("No temp root is configured. Ask the user to add one in the Temp folders panel.");
		const value = selector?.trim() ?? "";
		if (value === "") return roots[0];
		const exact = roots.find((root) => pathKey(root) === pathKey(value));
		if (exact !== void 0) return exact;
		const letter = /^([a-z]):?[\\/]?$/i.exec(value);
		const label = letter !== null && platform() === "win32" ? `${letter[1].toUpperCase()}:` : isAbsolute(value) ? volumeLabel(value) : void 0;
		const onVolume = label === void 0 ? void 0 : roots.find((root) => volumeLabel(root) === label);
		if (onVolume !== void 0) return onVolume;
		throw new Error(`No temp root on ${JSON.stringify(value)}. Configured roots: ${roots.map((root) => `${root} (${volumeLabel(root)})`).join(", ")}`);
	}
	/**
	* Create a fresh directory.
	* @param options.root - root selector; see {@link resolveRoot}.
	* @param options.purpose - short description used in the name.
	* @param options.sessionId - creating Session.
	* @returns absolute path.
	*/
	create(options) {
		return this.serial(async () => {
			const root = this.resolveRoot(options.root);
			await mkdir(root, { recursive: true });
			const name = [
				stamp(/* @__PURE__ */ new Date()),
				slug(options.purpose),
				randomBytes(2).toString("hex")
			].filter((part) => part !== "").join("-");
			const path = join(root, name);
			await mkdir(path);
			const now = Date.now();
			const index = await this.index(root);
			index.dirs[name] = {
				createdAt: now,
				lastUsedAt: now,
				...options.purpose?.trim() ? { purpose: options.purpose.trim().slice(0, 200) } : {},
				...options.sessionId === void 0 ? {} : { sessionId: options.sessionId }
			};
			await this.saveIndex(root);
			this.measured.set(pathKey(path), {
				bytes: 0,
				files: 0,
				newest: now,
				worktree: false
			});
			const list = this.dirsByRoot.get(pathKey(root)) ?? [];
			list.push(path);
			this.dirsByRoot.set(pathKey(root), list);
			return path;
		});
	}
	/**
	* Locate a managed directory: a direct child of a configured root.
	* @param path - absolute path, possibly inside the directory.
	* @returns the root and the directory, or undefined.
	*/
	locate(path) {
		if (!isAbsolute(path)) return void 0;
		const target = resolve(path);
		for (const root of this.roots()) {
			const rootKey = pathKey(root);
			let probe = target;
			while (pathKey(dirname(probe)) !== pathKey(probe)) {
				if (pathKey(dirname(probe)) === rootKey) return {
					root,
					dir: probe,
					name: basename(probe)
				};
				probe = dirname(probe);
			}
		}
	}
	/**
	* Record a use, which moves the directory to the back of the LRU order.
	* @param path - path inside a managed directory.
	* @returns whether it was managed.
	*/
	touch(path) {
		return this.serial(async () => {
			const found = this.locate(path);
			if (found === void 0) return false;
			const index = await this.index(found.root);
			const entry = index.dirs[found.name] ?? {
				createdAt: Date.now(),
				lastUsedAt: Date.now()
			};
			entry.lastUsedAt = Date.now();
			index.dirs[found.name] = entry;
			await this.saveIndex(found.root);
			return true;
		});
	}
	/**
	* Pin or unpin; pinned directories are never cleaned automatically or by bulk cleanup.
	* @param path - managed directory.
	* @param pinned - new state.
	*/
	setPinned(path, pinned) {
		return this.serial(async () => {
			const found = this.locate(path);
			if (found === void 0) throw new Error(`${path} is not a managed temp directory`);
			const index = await this.index(found.root);
			const now = Date.now();
			const entry = index.dirs[found.name] ?? {
				createdAt: now,
				lastUsedAt: this.measured.get(pathKey(found.dir))?.newest ?? now
			};
			entry.pinned = pinned || void 0;
			index.dirs[found.name] = entry;
			await this.saveIndex(found.root);
		});
	}
	/** Rebuild the directory list and sizes, then auto-clean when enabled. */
	scan(options = {}) {
		return this.serial(async () => {
			this.scanning = true;
			try {
				await this.scanNow();
				if (options.autoClean ?? this.settings().autoClean) {
					const report = await this.cleanNow("auto");
					if (report.removed > 0 || report.failed.length > 0) this.lastClean = report;
				}
			} finally {
				this.scanning = false;
			}
		});
	}
	async scanNow() {
		const next = /* @__PURE__ */ new Map();
		const live = /* @__PURE__ */ new Set();
		for (const root of this.roots()) {
			const dirs = [];
			try {
				const handle = await opendir(root);
				for await (const entry of handle) if (entry.isDirectory()) dirs.push(join(root, entry.name));
			} catch {}
			next.set(pathKey(root), dirs);
			const index = await this.index(root);
			let changed = false;
			for (const name of Object.keys(index.dirs)) if (!dirs.some((dir) => basename(dir) === name)) {
				delete index.dirs[name];
				changed = true;
			}
			if (changed) await this.saveIndex(root).catch((error) => {
				this.logger.warn(`temp-dirs: index save failed: ${String(error)}`);
			});
			for (const dir of dirs) {
				this.abort.signal.throwIfAborted();
				const metrics = await measureTree(dir, this.abort.signal);
				const worktree = (await worktreeAdmins(dir)).length > 0;
				this.measured.set(pathKey(dir), {
					...metrics,
					worktree
				});
				live.add(pathKey(dir));
			}
		}
		for (const key of [...this.measured.keys()]) if (!live.has(key)) this.measured.delete(key);
		this.dirsByRoot = next;
		this.lastScanAt = Date.now();
	}
	async rows() {
		const now = Date.now();
		const protectMs = this.settings().protectMinutes * 6e4;
		const rows = [];
		for (const root of this.roots()) {
			const index = await this.index(root);
			for (const dir of this.dirsByRoot.get(pathKey(root)) ?? []) {
				const name = basename(dir);
				const entry = index.dirs[name];
				const metrics = this.measured.get(pathKey(dir));
				const lastUsedAt = Math.max(entry?.lastUsedAt ?? 0, metrics?.newest ?? 0, entry?.createdAt ?? 0);
				rows.push({
					path: dir,
					name,
					root,
					purpose: entry?.purpose,
					sessionId: entry?.sessionId,
					createdAt: entry?.createdAt ?? metrics?.newest ?? 0,
					lastUsedAt,
					bytes: metrics?.bytes ?? -1,
					files: metrics?.files ?? 0,
					pinned: entry?.pinned === true,
					protected: now - lastUsedAt < protectMs,
					worktree: metrics?.worktree ?? false
				});
			}
		}
		return rows;
	}
	/**
	* Run a cleanup pass now.
	* @param mode - `lru`: oldest-used first until under the size limit; `idle`: past the idle limit; `all`: every
	* unpinned directory; `auto`: idle then lru, both skipping protected directories.
	* @returns what was removed.
	*/
	clean(mode) {
		return this.serial(async () => {
			const report = await this.cleanNow(mode);
			this.lastClean = report;
			return report;
		});
	}
	async cleanNow(mode) {
		const settings = this.settings();
		const now = Date.now();
		const rows = (await this.rows()).filter((row) => !row.pinned && (mode === "all" || !row.protected));
		const victims = /* @__PURE__ */ new Set();
		if (mode === "all") for (const row of rows) victims.add(row);
		if ((mode === "idle" || mode === "auto") && settings.maxIdleDays > 0) {
			for (const row of rows) if (now - row.lastUsedAt > settings.maxIdleDays * DAY) victims.add(row);
		}
		if ((mode === "lru" || mode === "auto") && settings.maxTotalGB > 0) {
			const limit = settings.maxTotalGB * GIB;
			let total = (await this.rows()).reduce((sum, row) => sum + Math.max(0, row.bytes), 0);
			for (const row of victims) total -= Math.max(0, row.bytes);
			for (const row of rows.toSorted((a, b) => a.lastUsedAt - b.lastUsedAt)) {
				if (total <= limit) break;
				if (victims.has(row)) continue;
				victims.add(row);
				total -= Math.max(0, row.bytes);
			}
		}
		const reason = mode === "auto" ? "auto" : mode === "lru" ? "manual-lru" : mode === "idle" ? "manual-idle" : "manual-all";
		return this.removeRows([...victims], reason);
	}
	/**
	* Remove specific managed directories, pinned ones included.
	* @param paths - managed directories.
	* @returns what was removed.
	*/
	remove(paths) {
		return this.serial(async () => {
			const rows = await this.rows();
			const failed = [];
			const targets = [];
			for (const path of paths) {
				const found = this.locate(path);
				const row = found === void 0 ? void 0 : rows.find((item) => pathKey(item.path) === pathKey(found.dir));
				if (row === void 0) failed.push({
					path,
					message: "not a managed temp directory"
				});
				else if (!targets.includes(row)) targets.push(row);
			}
			const report = await this.removeRows(targets, "remove");
			const merged = {
				...report,
				failed: [...failed, ...report.failed]
			};
			this.lastClean = merged;
			return merged;
		});
	}
	async removeRows(rows, reason) {
		let removed = 0;
		let freedBytes = 0;
		const failed = [];
		const touchedRoots = /* @__PURE__ */ new Set();
		for (const row of rows) try {
			await removeTree(row.path);
			removed++;
			freedBytes += Math.max(0, row.bytes);
			this.measured.delete(pathKey(row.path));
			const list = this.dirsByRoot.get(pathKey(row.root));
			if (list !== void 0) this.dirsByRoot.set(pathKey(row.root), list.filter((dir) => pathKey(dir) !== pathKey(row.path)));
			delete (await this.index(row.root)).dirs[row.name];
			touchedRoots.add(row.root);
		} catch (error) {
			failed.push({
				path: row.path,
				message: error instanceof Error ? error.message : String(error)
			});
		}
		for (const root of touchedRoots) await this.saveIndex(root).catch(() => void 0);
		if (removed > 0) this.logger.info(`temp-dirs: ${reason} removed ${removed} director${removed === 1 ? "y" : "ies"}, freed ${freedBytes} bytes`);
		return {
			at: Date.now(),
			reason,
			removed,
			freedBytes,
			failed
		};
	}
	async drives() {
		if (this.drivesCache !== void 0 && Date.now() - this.drivesCache.at < 3e4) return this.drivesCache.rows;
		const rows = await listDrives();
		this.drivesCache = {
			at: Date.now(),
			rows
		};
		return rows;
	}
	/** @returns complete page state. */
	async state() {
		if (!this.scanning && (this.lastScanAt === void 0 || Date.now() - this.lastScanAt > 6e4)) {
			this.scanning = true;
			this.scan({ autoClean: false }).catch((error) => {
				this.logger.warn(`temp-dirs: scan failed: ${String(error)}`);
			});
		}
		const dirs = await this.rows();
		const roots = await Promise.all(this.roots().map(async (root) => {
			const space = await volumeSpace(root);
			const mine = dirs.filter((row) => pathKey(row.root) === pathKey(root));
			let exists = true;
			try {
				await (await opendir(root)).close();
			} catch {
				exists = false;
			}
			return {
				path: root,
				exists,
				...space,
				volume: volumeLabel(root),
				used: mine.reduce((sum, row) => sum + Math.max(0, row.bytes), 0),
				count: mine.length
			};
		}));
		return {
			settings: {
				...this.settings(),
				roots: this.roots()
			},
			roots,
			drives: await this.drives(),
			dirs: dirs.toSorted((a, b) => b.lastUsedAt - a.lastUsedAt),
			totalBytes: dirs.reduce((sum, row) => sum + Math.max(0, row.bytes), 0),
			scanning: this.scanning,
			lastScanAt: this.lastScanAt,
			lastClean: this.lastClean,
			platform: platform()
		};
	}
	/**
	* Directories created by one Session, newest first.
	* @param sessionId - Session.
	* @returns rows.
	*/
	async sessionDirs(sessionId) {
		return (await this.rows()).filter((row) => row.sessionId === sessionId).toSorted((a, b) => b.lastUsedAt - a.lastUsedAt);
	}
};
//#endregion
//#region src/protocol.ts
/**
* Wire protocol shared by the Host RPC routes and the browser page. Types only
* plus constant names, so the client bundle stays free of Node imports.
*/
/** Connection owns authentication, correlation, transport, and cancellation. */
const CHANNEL = "/api";
/** RPC endpoint names. */
const METHODS = {
	state: "temp-dirs/state",
	rescan: "temp-dirs/rescan",
	remove: "temp-dirs/remove",
	clean: "temp-dirs/clean",
	pin: "temp-dirs/pin",
	config: "temp-dirs/config",
	create: "temp-dirs/create"
};
//#endregion
//#region src/index.ts
/** Validated configuration. */
const Config = z.object({
	roots: z.array(z.string()).default([defaultRoot()]).volatile().description("Absolute directories that hold temp folders, one per drive as needed. The first is the default."),
	maxTotalGB: z.number().min(0).default(20).volatile().description("Total size limit in GiB across every root; least recently used folders are removed above it. 0 disables."),
	maxIdleDays: z.number().min(0).default(14).volatile().description("Folders unused for this many days are removed. 0 disables."),
	autoClean: z.boolean().default(true).volatile().description("Clean automatically after each periodic scan."),
	protectMinutes: z.number().min(0).default(60).volatile().description("Folders used within this many minutes are never cleaned automatically."),
	scanIntervalMinutes: z.number().min(1).default(30).description("Minutes between background size scans.")
});
/** Required services. */
const inject = ["tools", "systemPrompt"];
const GUIDANCE = `# Temporary directories

When work needs scratch space and the user has not said where it goes, call \`temp_dir\` (action \`create\`) and put it in the returned directory instead of the workspace, the system temp folder, or an improvised path. This covers throwaway or helper scripts, downloads, generated or intermediate files, extracted archives, logs, build/test output, experiment clones, and \`git worktree\` checkouts. Reuse one directory for related work in a task; use \`list\` to find directories this session already created.

Roots may sit on several drives. Pass \`root\` (a drive letter or a listed root) on the same volume as the source when hard links, cheap moves/renames, or \`git worktree add\` next to a repository matter; otherwise omit it.

These directories are deleted automatically in least-recently-used order. Never leave a deliverable only there: anything the user should keep goes where they asked or into the workspace. Remove a directory with action \`remove\` once you are certain it is no longer needed.`;
function age(ms) {
	const minutes = Math.max(0, Math.round((Date.now() - ms) / 6e4));
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.round(minutes / 60);
	return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}
function size(bytes) {
	if (bytes < 0) return "size pending";
	const units = [
		"B",
		"KiB",
		"MiB",
		"GiB",
		"TiB"
	];
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}
function describeRow(row) {
	return `${row.path} — ${size(row.bytes)}, used ${age(row.lastUsedAt)}${row.purpose ? `, ${row.purpose}` : ""}${row.pinned ? ", pinned" : ""}`;
}
function describeReport(report) {
	const lines = [`Removed ${report.removed}, freed ${size(report.freedBytes)}.`];
	for (const failure of report.failed) lines.push(`Failed: ${failure.path}: ${failure.message}`);
	return lines.join("\n");
}
const removeSchema = z$1.object({ paths: z$1.array(z$1.string().min(1)).min(1).max(500) }).strict();
const cleanSchema = z$1.object({ mode: z$1.enum([
	"lru",
	"idle",
	"all"
]) }).strict();
const pinSchema = z$1.object({
	path: z$1.string().min(1),
	pinned: z$1.boolean()
}).strict();
const createSchema = z$1.object({
	root: z$1.string().optional(),
	purpose: z$1.string().max(200).optional()
}).strict();
const configSchema = z$1.object({ patch: z$1.object({
	roots: z$1.array(z$1.string().min(1).max(1e3)).max(26).optional(),
	maxTotalGB: z$1.number().min(0).max(1e6).optional(),
	maxIdleDays: z$1.number().min(0).max(36500).optional(),
	autoClean: z$1.boolean().optional(),
	protectMinutes: z$1.number().min(0).max(1e5).optional()
}).strict() }).strict();
/**
* Register the tool, guidance, background scans, and panel routes.
* @param ctx - plugin context.
* @param config - validated configuration.
*/
function apply(ctx, config) {
	const settings = () => ({
		roots: config.roots.get(),
		maxTotalGB: config.maxTotalGB.get(),
		maxIdleDays: config.maxIdleDays.get(),
		autoClean: config.autoClean.get(),
		protectMinutes: config.protectMinutes.get()
	});
	const manager = new TempDirManager(settings, {
		warn: (message) => {
			ctx.logger.warn(message);
		},
		info: (message) => {
			ctx.logger.info(message);
		}
	});
	const scan = () => manager.scan().catch((error) => {
		ctx.logger.warn(`temp-dirs: scan failed: ${String(error)}`);
	});
	ctx.effect(() => {
		const first = setTimeout(() => {
			scan();
		}, 5e3);
		const every = setInterval(() => {
			scan();
		}, config.scanIntervalMinutes * 6e4);
		first.unref?.();
		every.unref?.();
		return () => {
			clearTimeout(first);
			clearInterval(every);
			manager.dispose();
		};
	});
	ctx.systemPrompt.section({
		name: "tool:temp-dir",
		order: ctx.systemPrompt.getSectionOrder("TOOL_REPORT") + 50,
		text: GUIDANCE
	});
	ctx.tools.register(defineTool({
		name: "temp_dir",
		description: "Create, list, or remove managed scratch directories for scripts, intermediate files, downloads, and git worktrees. create returns a new empty directory and the configured roots; list shows this session's directories and the roots; remove deletes one managed directory (worktree admin entries included).",
		parameters: {
			action: {
				type: "string",
				required: true,
				enum: [
					"create",
					"list",
					"remove"
				],
				description: "Operation."
			},
			purpose: {
				type: "string",
				description: "create: a few words naming what the directory is for; it becomes part of the name."
			},
			root: {
				type: "string",
				description: "create: a drive letter such as \"D\" or one of the listed roots; omit for the default root."
			},
			path: {
				type: "string",
				description: "remove: the managed directory to delete."
			}
		},
		output: {
			schema: { type: "string" },
			render: (_args, value) => [{
				type: "text",
				text: value
			}]
		},
		async execute(args, exec) {
			const sessionId = exec.agent?.session.id;
			const rootsLine = () => {
				return `Roots: ${manager.roots().map((root, i) => `${root}${i === 0 ? " (default)" : ""}`).join(", ") || "none configured"}`;
			};
			if (args.action === "create") return `${await manager.create({
				root: args.root,
				purpose: args.purpose,
				sessionId
			})}\n${rootsLine()}`;
			if (args.action === "list") {
				const rows = sessionId === void 0 ? [] : await manager.sessionDirs(sessionId);
				return `${rows.length === 0 ? "This session has no temp directories yet." : rows.map(describeRow).join("\n")}\n${rootsLine()}`;
			}
			if (args.path === void 0 || args.path.trim() === "") throw new Error("remove requires path");
			const found = manager.locate(args.path);
			if (found === void 0 || found.dir.length !== args.path.trim().replace(/[\\/]+$/, "").length) throw new Error(`${args.path} is not a managed temp directory (a direct child of a temp root)`);
			return describeReport(await manager.remove([found.dir]));
		},
		presentCall: (args) => ({
			card: "generic",
			title: args.action === "create" ? `Create temp directory${args.purpose ? `: ${args.purpose}` : ""}` : args.action === "list" ? "List temp directories" : `Remove ${args.path ?? "temp directory"}`,
			kind: args.action === "remove" ? "delete" : args.action === "list" ? "read" : "other"
		})
	}));
	const saveSettings = async (patch) => {
		const editor = ctx.get("configEditor");
		const entry = ctx.fiber.entry;
		if (editor === void 0 || entry === void 0) throw new Error("Configuration cannot be saved in this profile");
		const next = {};
		for (const [key, value] of Object.entries(patch)) if (value !== void 0) next[key] = value;
		if (Array.isArray(next.roots)) next.roots = next.roots.map((root) => root.trim()).filter((root) => root !== "");
		await editor.edit(entry, (current) => ({
			...current,
			...next
		}));
	};
	const handler = async (endpoint, payload) => {
		const ok = (value) => ({
			ok: true,
			value
		});
		const bad = (message) => ({
			ok: false,
			error: {
				code: "temp-dirs/invalid-request",
				message,
				details: {}
			}
		});
		const mutation = async (report, created) => ({
			state: await manager.state(),
			report,
			created
		});
		switch (endpoint) {
			case METHODS.state: return ok(await manager.state());
			case METHODS.rescan:
				await manager.scan({ autoClean: false });
				return ok(await mutation());
			case METHODS.remove: {
				const parsed = removeSchema.safeParse(payload);
				if (!parsed.success) return bad(parsed.error.message);
				return ok(await mutation(await manager.remove(parsed.data.paths)));
			}
			case METHODS.clean: {
				const parsed = cleanSchema.safeParse(payload);
				if (!parsed.success) return bad(parsed.error.message);
				return ok(await mutation(await manager.clean(parsed.data.mode)));
			}
			case METHODS.pin: {
				const parsed = pinSchema.safeParse(payload);
				if (!parsed.success) return bad(parsed.error.message);
				await manager.setPinned(parsed.data.path, parsed.data.pinned);
				return ok(await mutation());
			}
			case METHODS.create: {
				const parsed = createSchema.safeParse(payload);
				if (!parsed.success) return bad(parsed.error.message);
				return ok(await mutation(void 0, await manager.create({
					root: parsed.data.root,
					purpose: parsed.data.purpose
				})));
			}
			case METHODS.config: {
				const parsed = configSchema.safeParse(payload);
				if (!parsed.success) return bad(parsed.error.message);
				await saveSettings(parsed.data.patch);
				if (parsed.data.patch.roots !== void 0) await manager.scan({ autoClean: false });
				return ok(await mutation());
			}
			default: return bad(`unknown endpoint ${endpoint}`);
		}
	};
	ctx.inject(["connection"], (scope) => {
		for (const endpoint of Object.values(METHODS)) scope.connection.fetch.register({
			path: `${CHANNEL}/${endpoint}`,
			methods: ["POST"],
			requestBody: "buffered",
			fetch: async (request) => {
				if (request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") return new Response(null, { status: 415 });
				let body;
				try {
					body = await request.json();
				} catch {
					return new Response(null, { status: 400 });
				}
				const parsed = clientRequestSchema.safeParse(body);
				if (!parsed.success || parsed.data.method !== endpoint) return new Response(null, { status: 400 });
				const result = await handler(endpoint, parsed.data.payload, request.signal, scope.connection.browserPeer).catch(transportError);
				return Response.json({
					type: "server-response",
					rpcId: parsed.data.rpcId,
					result
				});
			}
		});
	});
}
//#endregion
export { Config, apply, inject };

//# sourceMappingURL=index.js.map