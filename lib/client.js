window.__ModuleLoader__.load({
	id: "dsh-temp-dirs",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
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
		//#region src/client/locales.ts
		/** Chinese copy. */
		const zh = {
			panel: "临时文件夹",
			"page.title": "临时文件夹",
			"page.description": "智能体的脚本、中间文件和 worktree 默认写到这里，并按最近最少使用自动清理",
			"page.loading": "正在读取临时文件夹",
			"page.error": "无法读取临时文件夹",
			"page.retry": "重试",
			"action.rescan": "重新扫描",
			"action.scanning": "正在扫描",
			"action.cleanLru": "清理到上限以内",
			"action.cleanIdle": "清理闲置",
			"action.cleanAll": "全部清理",
			"summary.used": "已用",
			"summary.limit": "上限 {limit}",
			"summary.noLimit": "不限大小",
			"summary.count": "{count} 个文件夹",
			"summary.scannedAt": "{time}扫描",
			"summary.neverScanned": "尚未扫描",
			"summary.over": "超出上限",
			"report.removed": "已清理 {count} 个文件夹，释放 {size}",
			"report.nothing": "没有需要清理的文件夹",
			"report.failed": "{count} 个文件夹未能删除（可能有文件被占用）",
			"roots.title": "存放位置",
			"roots.description": "可以在多个盘上各放一个位置；智能体需要硬链接或在仓库同盘建 worktree 时会选择对应的盘。第一个是默认位置",
			"roots.default": "默认",
			"roots.makeDefault": "设为默认",
			"roots.remove": "移除位置",
			"roots.removeLast": "至少保留一个位置",
			"roots.missing": "尚未创建",
			"roots.space": "本盘可用 {free} / {total}",
			"roots.usage": "{count} 个 · {size}",
			"roots.add": "添加位置",
			"roots.addDrive": "添加 {drive}",
			"roots.custom": "自定义路径",
			"roots.customPlaceholder": "输入绝对路径，例如 E:\\scratch",
			"roots.addButton": "添加",
			"roots.invalid": "请输入绝对路径",
			"roots.duplicate": "这个位置已经存在",
			"roots.removeNote": "移除后其中的文件夹不会被删除，只是不再管理",
			"clean.title": "自动清理",
			"clean.description": "后台定期统计大小，按最近使用时间从旧到新清理",
			"clean.auto": "自动清理",
			"clean.autoDescription": "每次后台扫描后，删除闲置过久或超出总大小上限的文件夹",
			"clean.maxTotal": "总大小上限",
			"clean.maxTotalDescription": "所有位置合计超出时，从最久未使用的文件夹开始删除。0 表示不限",
			"clean.maxIdle": "闲置天数",
			"clean.maxIdleDescription": "超过这么多天未使用的文件夹会被删除。0 表示不按时间清理",
			"clean.protect": "保护时间",
			"clean.protectDescription": "最近这么多分钟内用过的文件夹不会被自动清理，避免删掉正在使用的目录",
			"unit.gb": "GB",
			"unit.days": "天",
			"unit.minutes": "分钟",
			"dirs.title": "文件夹",
			"dirs.empty": "还没有临时文件夹",
			"dirs.filterAll": "全部",
			"dirs.filterPinned": "已固定",
			"dirs.pending": "统计中",
			"dirs.files": "{count} 个文件",
			"dirs.pin": "固定（不会被清理）",
			"dirs.unpin": "取消固定",
			"dirs.copy": "复制路径",
			"dirs.copied": "已复制路径",
			"dirs.remove": "删除",
			"dirs.openSession": "打开创建它的会话",
			"dirs.worktree": "worktree",
			"dirs.protected": "刚用过",
			"dirs.pinned": "已固定",
			"confirm.allTitle": "全部清理？",
			"confirm.allDescription": "将删除 {count} 个未固定的文件夹（共 {size}），包括刚刚还在使用的。此操作无法撤销。",
			"confirm.removeTitle": "删除这个文件夹？",
			"confirm.removeDescription": "{path} 及其中所有内容（{size}）将被永久删除。",
			"confirm.cancel": "取消",
			"confirm.confirm": "删除",
			"confirm.close": "关闭",
			"save.failed": "保存失败：{message}",
			"error.generic": "操作失败：{message}",
			"time.now": "刚刚",
			"time.minutes": "{n} 分钟前",
			"time.hours": "{n} 小时前",
			"time.days": "{n} 天前",
			"time.months": "{n} 个月前",
			"time.years": "{n} 年前"
		};
		/** English copy in sentence case. */
		const en = {
			panel: "Temp folders",
			"page.title": "Temp folders",
			"page.description": "Agent scripts, intermediate files, and worktrees go here by default and are cleaned least recently used first",
			"page.loading": "Reading temp folders",
			"page.error": "Could not read temp folders",
			"page.retry": "Retry",
			"action.rescan": "Rescan",
			"action.scanning": "Scanning",
			"action.cleanLru": "Clean to the limit",
			"action.cleanIdle": "Clean idle",
			"action.cleanAll": "Clean all",
			"summary.used": "Used",
			"summary.limit": "Limit {limit}",
			"summary.noLimit": "No size limit",
			"summary.count": "{count} folders",
			"summary.scannedAt": "Scanned {time}",
			"summary.neverScanned": "Not scanned yet",
			"summary.over": "Over the limit",
			"report.removed": "Removed {count} folders, freed {size}",
			"report.nothing": "Nothing needed cleaning",
			"report.failed": "{count} folders could not be deleted (files may be in use)",
			"roots.title": "Locations",
			"roots.description": "Keep one location per drive if you like; agents pick the matching drive for hard links or worktrees next to a repository. The first one is the default",
			"roots.default": "Default",
			"roots.makeDefault": "Make default",
			"roots.remove": "Remove location",
			"roots.removeLast": "Keep at least one location",
			"roots.missing": "Not created yet",
			"roots.space": "{free} free of {total} on this drive",
			"roots.usage": "{count} · {size}",
			"roots.add": "Add location",
			"roots.addDrive": "Add {drive}",
			"roots.custom": "Custom path",
			"roots.customPlaceholder": "Absolute path, e.g. /data/scratch",
			"roots.addButton": "Add",
			"roots.invalid": "Enter an absolute path",
			"roots.duplicate": "This location already exists",
			"roots.removeNote": "Removing a location keeps its folders; they are no longer managed",
			"clean.title": "Automatic cleanup",
			"clean.description": "Sizes are measured in the background and folders are removed oldest use first",
			"clean.auto": "Clean automatically",
			"clean.autoDescription": "After each background scan, delete folders idle too long or over the total size limit",
			"clean.maxTotal": "Total size limit",
			"clean.maxTotalDescription": "Above this across all locations, the least recently used folders are deleted. 0 means no limit",
			"clean.maxIdle": "Idle days",
			"clean.maxIdleDescription": "Folders unused for this many days are deleted. 0 disables age-based cleanup",
			"clean.protect": "Protection window",
			"clean.protectDescription": "Folders used within this many minutes are never cleaned automatically",
			"unit.gb": "GB",
			"unit.days": "days",
			"unit.minutes": "min",
			"dirs.title": "Folders",
			"dirs.empty": "No temp folders yet",
			"dirs.filterAll": "All",
			"dirs.filterPinned": "Pinned",
			"dirs.pending": "Measuring",
			"dirs.files": "{count} files",
			"dirs.pin": "Pin (never cleaned)",
			"dirs.unpin": "Unpin",
			"dirs.copy": "Copy path",
			"dirs.copied": "Path copied",
			"dirs.remove": "Delete",
			"dirs.openSession": "Open the session that created it",
			"dirs.worktree": "worktree",
			"dirs.protected": "Recently used",
			"dirs.pinned": "Pinned",
			"confirm.allTitle": "Clean all?",
			"confirm.allDescription": "This deletes {count} unpinned folders ({size}), including ones used moments ago. This cannot be undone.",
			"confirm.removeTitle": "Delete this folder?",
			"confirm.removeDescription": "{path} and everything in it ({size}) will be permanently deleted.",
			"confirm.cancel": "Cancel",
			"confirm.confirm": "Delete",
			"confirm.close": "Close",
			"save.failed": "Could not save: {message}",
			"error.generic": "Failed: {message}",
			"time.now": "just now",
			"time.minutes": "{n}m ago",
			"time.hours": "{n}h ago",
			"time.days": "{n}d ago",
			"time.months": "{n}mo ago",
			"time.years": "{n}y ago"
		};
		/** Locale namespace registered by this plugin. */
		const NS = "tempDirs";
		//#endregion
		//#region src/client/store.ts
		const IDLE_POLL_MS = 15e3;
		const SCAN_POLL_MS = 1500;
		/**
		* Create the page source; it polls only while subscribed and the page is visible.
		* @param call - performs one RPC and returns its value or throws.
		* @returns the source.
		*/
		function createTempDirsSource(call, stateMethod) {
			let snapshot = {
				status: "loading",
				data: void 0,
				busy: void 0,
				notice: void 0
			};
			const listeners = /* @__PURE__ */ new Set();
			let timer;
			let inflight;
			let noticeId = 0;
			const publish = (next) => {
				snapshot = {
					...snapshot,
					...next
				};
				for (const listener of [...listeners]) listener();
			};
			const schedule = () => {
				if (timer !== void 0) clearTimeout(timer);
				timer = void 0;
				if (listeners.size === 0) return;
				timer = setTimeout(() => {
					timer = void 0;
					if (document.visibilityState === "visible") refresh();
					else schedule();
				}, snapshot.data?.scanning === true ? SCAN_POLL_MS : IDLE_POLL_MS);
			};
			const refresh = () => {
				inflight ??= (async () => {
					try {
						publish({
							status: "ready",
							data: await call(stateMethod, {})
						});
					} catch {
						publish({ status: "error" });
					}
				})().finally(() => {
					inflight = void 0;
					schedule();
				});
				return inflight;
			};
			const announce = (notice) => {
				publish({ notice: {
					...notice,
					id: ++noticeId
				} });
			};
			const onVisible = () => {
				if (document.visibilityState === "visible") refresh();
			};
			return {
				getSnapshot: () => snapshot,
				subscribe(listener) {
					listeners.add(listener);
					if (listeners.size === 1) {
						window.addEventListener("focus", onVisible);
						document.addEventListener("visibilitychange", onVisible);
						refresh();
					}
					return () => {
						if (!listeners.delete(listener) || listeners.size > 0) return;
						window.removeEventListener("focus", onVisible);
						document.removeEventListener("visibilitychange", onVisible);
						if (timer !== void 0) clearTimeout(timer);
						timer = void 0;
					};
				},
				refresh,
				async mutate(name, method, payload) {
					publish({ busy: name });
					try {
						const value = await call(method, payload);
						publish({
							status: "ready",
							data: value.state,
							busy: void 0
						});
						if (value.report !== void 0) announce({
							tone: value.report.failed.length > 0 ? "error" : "info",
							key: "report",
							report: value.report
						});
						schedule();
						return true;
					} catch (error) {
						publish({ busy: void 0 });
						announce({
							tone: "error",
							key: "error",
							message: error instanceof Error ? error.message : String(error)
						});
						return false;
					}
				},
				announce,
				dismiss: () => {
					publish({ notice: void 0 });
				}
			};
		}
		//#endregion
		//#region src/client/styles.ts
		/**
		* Stylesheet injected once per activation. The dynamic Client bundle carries no CSS Modules, so every class is
		* prefixed `dsh-temp-dirs-` and only theme tokens supply color, radius, and motion. Layout follows the host's
		* management pages (Plugins, Tasks): a 960px column, 20px heading, 14px section titles, hairline row dividers.
		*/
		const styles = `
.dsh-temp-dirs-page { display:flex; width:100%; height:100%; min-width:0; min-height:0; overflow:hidden; color:var(--dsw-alias-label-primary);
  background:var(--dsw-alias-bg-base); font-size:14px; line-height:1.6; }
.dsh-temp-dirs-scroll { flex:1; min-height:0; overflow:auto; scrollbar-gutter:stable; --dsh-scrollbar-width:9px; --dsh-scrollbar-thumb-border:2px; }
.dsh-temp-dirs-content { display:flex; flex-direction:column; gap:32px; max-width:960px; margin:0 auto; padding:0 clamp(24px, 4vw, 48px) 48px; }
@media (max-width: 767px) { .dsh-temp-dirs-content { padding-inline:20px; } }
.dsh-temp-dirs-heading { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:12px 16px; padding-top:28px; }
[data-platform='darwin'] .dsh-temp-dirs-heading { padding-top:calc(28px + var(--dsh-frame-top-clearance, 0px)); }
.dsh-temp-dirs-heading-text { min-width:0; flex:1 1 320px; }
.dsh-temp-dirs-heading h1 { margin:0; font-size:20px; line-height:28px; font-weight:500; }
.dsh-temp-dirs-heading p { margin:4px 0 0; color:var(--dsw-alias-label-tertiary); font-size:13px; line-height:20px; }
.dsh-temp-dirs-heading-actions { display:flex; flex-wrap:wrap; gap:8px; }
.dsh-temp-dirs-heading + * { margin-top:-12px; }

.dsh-temp-dirs-notice { display:flex; align-items:center; gap:8px; padding:10px 12px 10px 14px; border-radius:10px; background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-secondary); font-size:13px; line-height:20px; animation:dsh-temp-dirs-fade var(--ds-transition-duration, 200ms) var(--ds-ease-in-out, ease) both; }
.dsh-temp-dirs-notice[data-tone="error"] { color:var(--dsw-alias-state-error-primary); }
.dsh-temp-dirs-notice p { flex:1; margin:0; overflow-wrap:anywhere; }
.dsh-temp-dirs-notice-close { flex:none; width:24px; height:24px; padding:0; border:0; border-radius:var(--dsw-radius-sm); background:transparent;
  color:var(--dsw-alias-label-tertiary); font:inherit; font-size:16px; line-height:24px; cursor:pointer; }

.dsh-temp-dirs-summary { display:flex; flex-direction:column; gap:10px; padding:16px 18px; border:0.5px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-lg, 16px); background:var(--dsw-alias-bg-layer-1); }
.dsh-temp-dirs-summary-figures { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 10px; }
.dsh-temp-dirs-summary-label { color:var(--dsw-alias-label-tertiary); font-size:13px; }
.dsh-temp-dirs-summary-value { font-size:24px; line-height:32px; font-weight:500; font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-summary-limit { color:var(--dsw-alias-label-tertiary); font-size:13px; }
.dsh-temp-dirs-over { color:var(--dsw-alias-state-error-primary); }
.dsh-temp-dirs-meter, .dsh-temp-dirs-root-meter { position:relative; height:6px; overflow:hidden; border-radius:3px; background:var(--dsw-alias-border-l1); }
.dsh-temp-dirs-meter > span, .dsh-temp-dirs-root-meter > span { position:absolute; inset:0 auto 0 0; border-radius:inherit; background:var(--dsw-alias-brand-primary);
  transition:width var(--ds-transition-duration, 200ms) var(--ds-ease-in-out, ease); }
.dsh-temp-dirs-summary[data-over] .dsh-temp-dirs-meter > span { background:var(--dsw-alias-state-error-primary); }
.dsh-temp-dirs-root-meter { height:4px; width:100%; max-width:280px; }
.dsh-temp-dirs-root-meter > span { background:var(--dsw-alias-label-secondary); opacity:.45; }
.dsh-temp-dirs-summary-meta { display:flex; flex-wrap:wrap; gap:4px 16px; color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:18px; }

.dsh-temp-dirs-section { display:flex; flex-direction:column; }
.dsh-temp-dirs-section-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.dsh-temp-dirs-section-heading { margin:0; color:var(--dsw-alias-label-primary); font-size:14px; line-height:20px; font-weight:500; }
.dsh-temp-dirs-section-description { margin:4px 0 0; color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:18px; }

.dsh-temp-dirs-roots { display:flex; flex-direction:column; margin:8px 0 0; padding:0; list-style:none; }
.dsh-temp-dirs-root { display:flex; align-items:center; gap:14px; padding:12px 0; border-bottom:0.5px solid var(--dsw-alias-border-l2); }
.dsh-temp-dirs-drive { display:grid; flex:none; place-items:center; min-width:36px; height:36px; padding:0 6px; box-sizing:border-box; border-radius:var(--dsw-radius-md, 10px);
  background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:13px; font-weight:500; font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-root-main { display:flex; flex:1; flex-direction:column; gap:4px; min-width:0; }
.dsh-temp-dirs-root-path { display:flex; align-items:center; gap:8px; min-width:0; font-size:14px; line-height:20px; }
.dsh-temp-dirs-root-meta { display:flex; flex-wrap:wrap; gap:2px 14px; color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:18px; font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-root-actions { display:flex; flex:none; align-items:center; gap:4px; }
.dsh-temp-dirs-ellipsis { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

.dsh-temp-dirs-add { display:flex; flex-direction:column; gap:10px; padding-top:14px; }
.dsh-temp-dirs-add-drives { display:flex; flex-wrap:wrap; gap:8px; }
.dsh-temp-dirs-add-free { margin-left:6px; color:var(--dsw-alias-label-tertiary); font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-add-custom { display:flex; align-items:center; gap:8px; max-width:560px; }
.dsh-temp-dirs-add-input { flex:1; min-width:0; }
.dsh-temp-dirs-field-error { margin:0; color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:18px; }

.dsh-temp-dirs-lines { display:flex; flex-direction:column; margin-top:8px; }
.dsh-temp-dirs-line { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:14px 0; border-bottom:0.5px solid var(--dsw-alias-border-l2); }
.dsh-temp-dirs-line:last-child { border-bottom:0; }
.dsh-temp-dirs-line-text { min-width:0; flex:1 1 220px; }
.dsh-temp-dirs-line-title { color:var(--dsw-alias-label-primary); font-size:14px; line-height:20px; }
.dsh-temp-dirs-line-description { margin-top:4px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; }
.dsh-temp-dirs-line-control { flex:none; display:flex; align-items:center; }
.dsh-temp-dirs-number { display:inline-flex; align-items:center; gap:8px; }
.dsh-temp-dirs-number-input { width:96px; }
.dsh-temp-dirs-number-input input { text-align:right; font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-number-unit { min-width:32px; color:var(--dsw-alias-label-tertiary); font-size:13px; }

.dsh-temp-dirs-filters { display:flex; gap:4px; }
.dsh-temp-dirs-filter { display:inline-flex; align-items:center; height:28px; padding:0 10px; border:0; border-radius:14px; background:transparent;
  color:var(--dsw-alias-label-tertiary); font:inherit; font-size:13px; white-space:nowrap; cursor:pointer; }
.dsh-temp-dirs-filter[aria-pressed="true"] { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.dsh-temp-dirs-rows { display:flex; flex-direction:column; gap:2px; margin:8px 0 0; padding:0; list-style:none; }
.dsh-temp-dirs-row { display:flex; align-items:center; gap:12px; padding:8px; border-radius:12px;
  animation:dsh-temp-dirs-fade var(--ds-transition-duration, 200ms) var(--ds-ease-in-out, ease) both; }
.dsh-temp-dirs-row-glyph { display:grid; flex:none; place-items:center; width:16px; color:var(--dsw-alias-label-tertiary); }
.dsh-temp-dirs-row[data-pinned] .dsh-temp-dirs-row-glyph { color:var(--dsw-alias-brand-primary); }
.dsh-temp-dirs-row-main { display:flex; flex:1; flex-direction:column; min-width:0; }
.dsh-temp-dirs-row-title { display:flex; align-items:center; gap:8px; min-width:0; font-weight:500; line-height:22px; }
.dsh-temp-dirs-row-path { overflow:hidden; color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:18px; text-overflow:ellipsis; white-space:nowrap;
  font-family:var(--dsw-font-family-mono, ui-monospace, monospace); }
.dsh-temp-dirs-row-meta { display:flex; flex:none; flex-direction:column; align-items:flex-end; color:var(--dsw-alias-label-secondary); font-size:13px;
  line-height:20px; white-space:nowrap; font-variant-numeric:tabular-nums; }
.dsh-temp-dirs-row-meta time { color:var(--dsw-alias-label-caption); font-size:12px; line-height:18px; }
.dsh-temp-dirs-row-actions { display:flex; flex:none; align-items:center; gap:2px; opacity:0; transition:opacity var(--ds-transition-duration-fast, 120ms) var(--ds-ease-in-out, ease); }
.dsh-temp-dirs-row:focus-within .dsh-temp-dirs-row-actions { opacity:1; }
@media (hover: none) { .dsh-temp-dirs-row-actions { opacity:1; } }
.dsh-temp-dirs-icon-button { display:grid; flex:none; place-items:center; width:28px; height:28px; padding:0; border:0; border-radius:var(--dsw-radius-sm);
  background:transparent; color:var(--dsw-alias-label-tertiary); cursor:pointer; }
.dsh-temp-dirs-icon-button:disabled { cursor:default; opacity:.4; }
.dsh-temp-dirs-icon-button[aria-pressed="true"] { color:var(--dsw-alias-brand-primary); }
.dsh-temp-dirs-icon-button:focus-visible, .dsh-temp-dirs-filter:focus-visible, .dsh-temp-dirs-notice-close:focus-visible {
  outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-2px; }

.dsh-temp-dirs-empty { display:flex; flex-direction:column; align-items:center; padding:40px 20px; text-align:center; color:var(--dsw-alias-label-tertiary); font-size:14px; }
.dsh-temp-dirs-empty p { margin:0; }
.dsh-temp-dirs-empty-glyph { margin-bottom:12px; color:var(--dsw-alias-label-caption); }
.dsh-temp-dirs-empty-action { margin-top:16px; }
.dsh-temp-dirs-modal-footer { display:flex; justify-content:flex-end; gap:8px; }
.dsh-temp-dirs-danger { background:var(--dsw-alias-state-error-primary) !important; color:var(--dsw-alias-label-on-color, #fff) !important; }

.dsh-temp-dirs-panel-icon { position:relative; display:inline-grid; place-items:center; }
.dsh-temp-dirs-alert-dot { position:absolute; top:-1px; right:-2px; width:6px; height:6px; border-radius:50%; background:var(--dsw-alias-state-error-primary);
  box-shadow:0 0 0 1.5px var(--dsw-alias-bg-base); }

@media (hover: hover) {
  .dsh-temp-dirs-row:hover { background:var(--dsw-alias-interactive-bg-hover); }
  .dsh-temp-dirs-row:hover .dsh-temp-dirs-row-actions { opacity:1; }
  .dsh-temp-dirs-icon-button:not(:disabled):hover, .dsh-temp-dirs-notice-close:hover { color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-interactive-bg-hover); }
  .dsh-temp-dirs-icon-button[data-tone="danger"]:not(:disabled):hover { color:var(--dsw-alias-state-error-primary); }
  .dsh-temp-dirs-filter:hover { background:var(--dsw-alias-interactive-bg-hover); }
}
@keyframes dsh-temp-dirs-fade { from { opacity:0; } to { opacity:1; } }
@media (prefers-reduced-motion: reduce) {
  .dsh-temp-dirs-row, .dsh-temp-dirs-notice { animation:none; }
  .dsh-temp-dirs-meter > span, .dsh-temp-dirs-root-meter > span, .dsh-temp-dirs-row-actions { transition:none; }
}
`;
		//#endregion
		//#region src/client/TempDirsPage.tsx
		/** Temp folders main panel: usage summary, locations per drive, cleanup policy, and the folder list. */
		const GIB = 1024 ** 3;
		/**
		* Compact byte text in binary units.
		* @param bytes - byte count.
		* @returns text such as `1.4 GB`.
		*/
		function bytesText(bytes) {
			if (bytes < 0) return "—";
			const units = [
				"B",
				"KB",
				"MB",
				"GB",
				"TB"
			];
			let value = bytes;
			let unit = 0;
			while (value >= 1024 && unit < units.length - 1) {
				value /= 1024;
				unit++;
			}
			return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
		}
		function timeLabel(at, t) {
			const { unit, n } = (0, _deepseek_ai_dsh_client_ui_primitives.relativeTime)(at, Date.now());
			return t(`time.${unit}`, { n });
		}
		/**
		* Sidebar glyph; a red dot marks usage over the size limit.
		* @param props - requested size and the state source.
		* @returns the decorative icon.
		*/
		function TempDirsIcon({ size, useTemp }) {
			const over = useTemp((value) => value.data !== void 0 && value.data.settings.maxTotalGB > 0 && value.data.totalBytes > value.data.settings.maxTotalGB * GIB);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: "dsh-temp-dirs-panel-icon",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderOpenOutlineRegular, { size }), over && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "dsh-temp-dirs-alert-dot",
					"aria-hidden": "true"
				})]
			});
		}
		/** Number field that commits on blur or Enter. */
		function NumberField({ value, unit, label, disabled, onCommit }) {
			const [draft, setDraft] = (0, react.useState)(String(value));
			(0, react.useEffect)(() => {
				setDraft(String(value));
			}, [value]);
			const commit = () => {
				const next = Number(draft);
				if (draft.trim() === "" || !Number.isFinite(next) || next < 0) {
					setDraft(String(value));
					return;
				}
				if (next !== value) onCommit(next);
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: "dsh-temp-dirs-number",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
					className: "dsh-temp-dirs-number-input",
					type: "number",
					min: 0,
					inputMode: "decimal",
					"aria-label": label,
					value: draft,
					disabled,
					onChange: (event) => {
						setDraft(event.target.value);
					},
					onBlur: commit,
					onKeyDown: (event) => {
						if (event.key === "Enter") event.currentTarget.blur();
					}
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "dsh-temp-dirs-number-unit",
					children: unit
				})]
			});
		}
		/** One configuration line. */
		function Line({ title, description, children }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-temp-dirs-line",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dsh-temp-dirs-line-text",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsh-temp-dirs-line-title",
						children: title
					}), description !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dsh-temp-dirs-line-description",
						children: description
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsh-temp-dirs-line-control",
					children
				})]
			});
		}
		function isAbsolutePath(path, platform) {
			return platform === "win32" ? /^[a-z]:[\\/]/i.test(path) || /^\\\\/.test(path) : path.startsWith("/");
		}
		function samePath(a, b, platform) {
			const norm = (value) => {
				const trimmed = value.replace(/[\\/]+$/, "");
				return platform === "win32" ? trimmed.replaceAll("/", "\\").toLowerCase() : trimmed;
			};
			return norm(a) === norm(b);
		}
		/** Locations section. */
		function Roots({ data, busy, t, saveSettings }) {
			const [custom, setCustom] = (0, react.useState)("");
			const [error, setError] = (0, react.useState)();
			const roots = data.settings.roots;
			const save = (next) => {
				saveSettings({ roots: [...next] });
			};
			const add = (path) => {
				const value = path.trim();
				if (!isAbsolutePath(value, data.platform)) {
					setError(t("roots.invalid"));
					return;
				}
				if (roots.some((root) => samePath(root, value, data.platform))) {
					setError(t("roots.duplicate"));
					return;
				}
				setError(void 0);
				setCustom("");
				save([...roots, value]);
			};
			const volumes = new Set(data.roots.map((root) => root.volume));
			const freeDrives = data.drives.filter((drive) => !volumes.has(data.platform === "win32" ? drive.mount.slice(0, 2).toUpperCase() : drive.mount));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsh-temp-dirs-section",
				"aria-labelledby": "dsh-temp-dirs-roots",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
						id: "dsh-temp-dirs-roots",
						className: "dsh-temp-dirs-section-heading",
						children: t("roots.title")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsh-temp-dirs-section-description",
						children: t("roots.description")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dsh-temp-dirs-roots",
						children: data.roots.map((root, index) => {
							const ratio = root.total > 0 ? Math.min(1, (root.total - root.free) / root.total) : 0;
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
								className: "dsh-temp-dirs-root",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsh-temp-dirs-drive",
										"aria-hidden": "true",
										children: root.volume
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-temp-dirs-root-main",
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsh-temp-dirs-root-path",
												children: [
													/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: "dsh-temp-dirs-ellipsis",
														title: root.path,
														children: root.path
													}),
													index === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
														tone: "solid",
														children: t("roots.default")
													}),
													!root.exists && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, { children: t("roots.missing") })
												]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dsh-temp-dirs-root-meter",
												"aria-hidden": "true",
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { style: { width: `${ratio * 100}%` } })
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "dsh-temp-dirs-root-meta",
												children: [root.total > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("roots.space", {
													free: bytesText(root.free),
													total: bytesText(root.total)
												}) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("roots.usage", {
													count: root.count,
													size: bytesText(root.used)
												}) })]
											})
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-temp-dirs-root-actions",
										children: [index > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "ghost",
											disabled: busy,
											onClick: () => {
												save([root.path, ...roots.filter((_, i) => i !== index)]);
											},
											children: t("roots.makeDefault")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsh-temp-dirs-icon-button",
											disabled: busy || roots.length <= 1,
											"aria-label": roots.length <= 1 ? t("roots.removeLast") : t("roots.remove"),
											title: roots.length <= 1 ? t("roots.removeLast") : `${t("roots.remove")} — ${t("roots.removeNote")}`,
											onClick: () => {
												save(roots.filter((_, i) => i !== index));
											},
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular, { size: 16 })
										})]
									})
								]
							}, root.path);
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-temp-dirs-add",
						children: [
							freeDrives.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dsh-temp-dirs-add-drives",
								role: "group",
								"aria-label": t("roots.add"),
								children: freeDrives.map((drive) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									size: "sm",
									variant: "outline",
									disabled: busy,
									icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlusOutlineRegular, { size: 14 }),
									title: drive.suggested,
									onClick: () => {
										add(drive.suggested);
									},
									children: [t("roots.addDrive", { drive: data.platform === "win32" ? drive.mount.slice(0, 2) : drive.mount }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dsh-temp-dirs-add-free",
										children: bytesText(drive.free)
									})]
								}, drive.mount))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
								className: "dsh-temp-dirs-add-custom",
								onSubmit: (event) => {
									event.preventDefault();
									add(custom);
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
									className: "dsh-temp-dirs-add-input",
									value: custom,
									placeholder: t("roots.customPlaceholder"),
									"aria-label": t("roots.custom"),
									icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderCloseRegular, { size: 16 }),
									disabled: busy,
									onChange: (event) => {
										setCustom(event.target.value);
										setError(void 0);
									}
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									type: "submit",
									size: "sm",
									variant: "outline",
									disabled: busy || custom.trim() === "",
									children: t("roots.addButton")
								})]
							}),
							error !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dsh-temp-dirs-field-error",
								role: "alert",
								children: error
							})
						]
					})
				]
			});
		}
		/** Cleanup policy section. */
		function Policy({ settings, busy, t, saveSettings }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsh-temp-dirs-section",
				"aria-labelledby": "dsh-temp-dirs-policy",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
						id: "dsh-temp-dirs-policy",
						className: "dsh-temp-dirs-section-heading",
						children: t("clean.title")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dsh-temp-dirs-section-description",
						children: t("clean.description")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-temp-dirs-lines",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Line, {
								title: t("clean.auto"),
								description: t("clean.autoDescription"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
									checked: settings.autoClean,
									label: t("clean.auto"),
									disabled: busy,
									onChange: (next) => {
										saveSettings({ autoClean: next });
									}
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Line, {
								title: t("clean.maxTotal"),
								description: t("clean.maxTotalDescription"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberField, {
									value: settings.maxTotalGB,
									unit: t("unit.gb"),
									label: t("clean.maxTotal"),
									disabled: busy,
									onCommit: (next) => {
										saveSettings({ maxTotalGB: next });
									}
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Line, {
								title: t("clean.maxIdle"),
								description: t("clean.maxIdleDescription"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberField, {
									value: settings.maxIdleDays,
									unit: t("unit.days"),
									label: t("clean.maxIdle"),
									disabled: busy,
									onCommit: (next) => {
										saveSettings({ maxIdleDays: next });
									}
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Line, {
								title: t("clean.protect"),
								description: t("clean.protectDescription"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberField, {
									value: settings.protectMinutes,
									unit: t("unit.minutes"),
									label: t("clean.protect"),
									disabled: busy,
									onCommit: (next) => {
										saveSettings({ protectMinutes: next });
									}
								})
							})
						]
					})
				]
			});
		}
		/** One folder row. */
		function DirRow({ row, busy, multiRoot, t, actions }) {
			const sessionOpenable = row.sessionId !== void 0 && actions.canOpenSession(row.sessionId);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
				className: "dsh-temp-dirs-row",
				"data-pinned": row.pinned || void 0,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dsh-temp-dirs-row-glyph",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderCloseRegular, { size: 16 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-temp-dirs-row-main",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dsh-temp-dirs-row-title",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dsh-temp-dirs-ellipsis",
									title: row.path,
									children: row.purpose ?? row.name
								}),
								row.worktree && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, { children: t("dirs.worktree") }),
								row.pinned && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, { children: t("dirs.pinned") }),
								!row.pinned && row.protected && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, { children: t("dirs.protected") })
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dsh-temp-dirs-row-path",
							title: row.path,
							children: multiRoot ? row.path : row.name
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-temp-dirs-row-meta",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: row.bytes < 0 ? t("dirs.pending") : bytesText(row.bytes) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("time", {
							dateTime: new Date(row.lastUsedAt).toISOString(),
							children: timeLabel(row.lastUsedAt, t)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-temp-dirs-row-actions",
						children: [
							sessionOpenable && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-temp-dirs-icon-button",
								"aria-label": t("dirs.openSession"),
								title: t("dirs.openSession"),
								onClick: () => {
									actions.openSession(row.sessionId);
								},
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconLinkOutlineRegular, { size: 16 })
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-temp-dirs-icon-button",
								"aria-label": t("dirs.copy"),
								title: t("dirs.copy"),
								onClick: () => {
									actions.copyPath(row.path);
								},
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCopyOutlineRegular, { size: 16 })
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-temp-dirs-icon-button",
								"aria-pressed": row.pinned,
								disabled: busy,
								"aria-label": row.pinned ? t("dirs.unpin") : t("dirs.pin"),
								title: row.pinned ? t("dirs.unpin") : t("dirs.pin"),
								onClick: () => {
									actions.pin(row.path, !row.pinned);
								},
								children: row.pinned ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPinFillRegular, { size: 16 }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPinOutlineRegular, { size: 16 })
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-temp-dirs-icon-button",
								"data-tone": "danger",
								disabled: busy,
								"aria-label": t("dirs.remove"),
								title: t("dirs.remove"),
								onClick: () => {
									actions.askRemove(row);
								},
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular, { size: 16 })
							})
						]
					})
				]
			});
		}
		/**
		* Render the panel.
		* @param props - sources, actions, and copy.
		* @returns the page.
		*/
		function TempDirsPage(props) {
			const { useTemp, t } = props;
			const snapshot = useTemp((value) => value);
			const [filter, setFilter] = (0, react.useState)("all");
			const [confirm, setConfirm] = (0, react.useState)();
			const data = snapshot.data;
			const busy = snapshot.busy !== void 0;
			const rows = (0, react.useMemo)(() => (data?.dirs ?? []).filter((row) => filter === "all" || row.pinned), [data, filter]);
			const notice = snapshot.notice;
			(0, react.useEffect)(() => {
				if (notice === void 0 || notice.tone === "error") return;
				const timer = setTimeout(() => {
					props.dismiss();
				}, 6e3);
				return () => {
					clearTimeout(timer);
				};
			}, [notice?.id]);
			const cleanable = (data?.dirs ?? []).filter((row) => !row.pinned);
			const limit = (data?.settings.maxTotalGB ?? 0) * GIB;
			const ratio = data === void 0 || limit <= 0 ? 0 : Math.min(1, data.totalBytes / limit);
			const over = data !== void 0 && limit > 0 && data.totalBytes > limit;
			const noticeText = notice === void 0 ? void 0 : notice.key === "copied" ? t("dirs.copied") : notice.key === "error" ? t("error.generic", { message: notice.message ?? "" }) : notice.report === void 0 ? void 0 : [notice.report.removed > 0 ? t("report.removed", {
				count: notice.report.removed,
				size: bytesText(notice.report.freedBytes)
			}) : t("report.nothing"), notice.report.failed.length > 0 ? t("report.failed", { count: notice.report.failed.length }) : void 0].filter(Boolean).join(" · ");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dsh-temp-dirs-page",
				"aria-label": t("page.title"),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dsh-temp-dirs-scroll",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-temp-dirs-content",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
								className: "dsh-temp-dirs-heading",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsh-temp-dirs-heading-text",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h1", { children: t("page.title") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("page.description") })]
								}), data !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsh-temp-dirs-heading-actions",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "outline",
											disabled: busy || data.scanning,
											icon: data.scanning ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: "ongoing" }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconRefreshOutlineRegular, { size: 16 }),
											onClick: () => {
												props.rescan();
											},
											children: data.scanning ? t("action.scanning") : t("action.rescan")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "outline",
											disabled: busy || data.settings.maxTotalGB <= 0,
											onClick: () => {
												props.clean("lru");
											},
											children: t("action.cleanLru")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "outline",
											disabled: busy || data.settings.maxIdleDays <= 0,
											onClick: () => {
												props.clean("idle");
											},
											children: t("action.cleanIdle")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "outline",
											disabled: busy || cleanable.length === 0,
											icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular, { size: 16 }),
											onClick: () => {
												setConfirm({ kind: "all" });
											},
											children: t("action.cleanAll")
										})
									]
								})]
							}),
							noticeText !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsh-temp-dirs-notice",
								"data-tone": notice?.tone,
								role: notice?.tone === "error" ? "alert" : "status",
								children: [
									notice?.tone === "error" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningOutlineRegular, { size: 16 }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: noticeText }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dsh-temp-dirs-notice-close",
										"aria-label": t("confirm.close"),
										onClick: () => {
											props.dismiss();
										},
										children: "×"
									})
								]
							}),
							snapshot.status === "loading" && data === void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dsh-temp-dirs-empty",
								role: "status",
								"aria-label": t("page.loading"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: "ongoing" })
							}),
							snapshot.status === "error" && data === void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dsh-temp-dirs-empty",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningOutlineRegular, {
										size: 24,
										className: "dsh-temp-dirs-empty-glyph"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
										role: "alert",
										children: t("page.error")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "outline",
										className: "dsh-temp-dirs-empty-action",
										onClick: () => {
											props.retry();
										},
										children: t("page.retry")
									})
								]
							}),
							data !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dsh-temp-dirs-summary",
									"data-over": over || void 0,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: "dsh-temp-dirs-summary-figures",
											children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: "dsh-temp-dirs-summary-label",
													children: t("summary.used")
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: "dsh-temp-dirs-summary-value",
													children: bytesText(data.totalBytes)
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: "dsh-temp-dirs-summary-limit",
													children: [limit > 0 ? t("summary.limit", { limit: bytesText(limit) }) : t("summary.noLimit"), over && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [" · ", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
														className: "dsh-temp-dirs-over",
														children: t("summary.over")
													})] })]
												})
											]
										}),
										limit > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: "dsh-temp-dirs-meter",
											role: "meter",
											"aria-valuemin": 0,
											"aria-valuemax": 100,
											"aria-valuenow": Math.round(ratio * 100),
											"aria-label": t("summary.used"),
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { style: { width: `${ratio * 100}%` } })
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: "dsh-temp-dirs-summary-meta",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("summary.count", { count: data.dirs.length }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: data.lastScanAt === void 0 ? t("summary.neverScanned") : t("summary.scannedAt", { time: timeLabel(data.lastScanAt, t) }) })]
										})
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Roots, {
									data,
									busy,
									t,
									saveSettings: props.saveSettings
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Policy, {
									settings: data.settings,
									busy,
									t,
									saveSettings: props.saveSettings
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
									className: "dsh-temp-dirs-section",
									"aria-labelledby": "dsh-temp-dirs-list",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dsh-temp-dirs-section-head",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
											id: "dsh-temp-dirs-list",
											className: "dsh-temp-dirs-section-heading",
											children: t("dirs.title")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: "dsh-temp-dirs-filters",
											role: "group",
											children: ["all", "pinned"].map((value) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: "dsh-temp-dirs-filter",
												"aria-pressed": filter === value,
												onClick: () => {
													setFilter(value);
												},
												children: t(value === "all" ? "dirs.filterAll" : "dirs.filterPinned")
											}, value))
										})]
									}), rows.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dsh-temp-dirs-empty",
										role: "status",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderOpenOutlineRegular, {
											size: 24,
											className: "dsh-temp-dirs-empty-glyph"
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("dirs.empty") })]
									}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
										className: "dsh-temp-dirs-rows",
										"aria-busy": data.scanning,
										children: rows.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DirRow, {
											row,
											busy,
											multiRoot: data.roots.length > 1,
											t,
											actions: {
												pin: props.pin,
												copyPath: props.copyPath,
												openSession: props.openSession,
												canOpenSession: props.canOpenSession,
												askRemove: (target) => {
													setConfirm({
														kind: "remove",
														row: target
													});
												}
											}
										}, row.path))
									})]
								})
							] })
						]
					})
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Modal, {
					open: confirm !== void 0,
					onClose: () => {
						setConfirm(void 0);
					},
					title: confirm?.kind === "remove" ? t("confirm.removeTitle") : t("confirm.allTitle"),
					closeLabel: t("confirm.close"),
					description: confirm === void 0 ? "" : confirm.kind === "remove" ? t("confirm.removeDescription", {
						path: confirm.row.path,
						size: bytesText(confirm.row.bytes)
					}) : t("confirm.allDescription", {
						count: cleanable.length,
						size: bytesText(cleanable.reduce((sum, row) => sum + Math.max(0, row.bytes), 0))
					}),
					footer: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-temp-dirs-modal-footer",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							variant: "outline",
							onClick: () => {
								setConfirm(void 0);
							},
							children: t("confirm.cancel")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							variant: "primary",
							"data-modal-autofocus": true,
							className: "dsh-temp-dirs-danger",
							onClick: () => {
								const current = confirm;
								setConfirm(void 0);
								if (current?.kind === "remove") props.remove(current.row.path);
								else props.clean("all");
							},
							children: t("confirm.confirm")
						})]
					})
				})]
			});
		}
		//#endregion
		//#region src/client/index.ts
		const PANEL_ID = "temp-dirs";
		/** Services read by the contributions. */
		const inject = [
			"slots",
			"locale",
			"connection",
			"uiWorkspace",
			"sessions",
			"workspaces"
		];
		/**
		* Register the panel and its sidebar entry.
		* @param ctx - browser plugin context.
		*/
		function apply(ctx) {
			const connection = ctx.get("connection");
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}));
			const t = ctx.locale.bind(NS);
			ctx.effect(() => {
				const style = document.createElement("style");
				style.dataset.dshTempDirs = "";
				style.textContent = styles;
				document.head.append(style);
				return () => style.remove();
			});
			const call = async (method, payload) => {
				const result = await connection.rpc.call(CHANNEL, method, payload);
				if (!result.ok) throw new Error(result.error.message);
				return result.value;
			};
			const temp = createTempDirsSource(call, METHODS.state);
			const canOpenSession = (id) => {
				const sessions = ctx.sessions.list.getSnapshot();
				const workspaces = ctx.workspaces.list.getSnapshot();
				if (workspaces.state === "error" || sessions.phase === "pending" || workspaces.phase === "pending") return false;
				return !workspaces.archivedSessionIds.includes(id) && sessions.ids.includes(id);
			};
			const injected = {
				hooks: { temp },
				rescan: () => {
					temp.mutate("rescan", METHODS.rescan, {});
				},
				clean: (mode) => {
					temp.mutate("clean", METHODS.clean, { mode });
				},
				remove: (path) => {
					temp.mutate("remove", METHODS.remove, { paths: [path] });
				},
				pin: (path, pinned) => {
					temp.mutate("pin", METHODS.pin, {
						path,
						pinned
					});
				},
				saveSettings: (patch) => temp.mutate("config", METHODS.config, { patch }),
				copyPath: (path) => {
					(0, _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(path).then((ok) => {
						temp.announce(ok ? {
							tone: "info",
							key: "copied"
						} : {
							tone: "error",
							key: "error",
							message: path
						});
					});
				},
				openSession: (id) => {
					if (canOpenSession(id)) ctx.uiWorkspace.openSession(id);
				},
				canOpenSession,
				dismiss: () => {
					temp.dismiss();
				},
				retry: () => {
					temp.refresh();
				}
			};
			ctx.slots.inject("main", () => ctx.slots.register({
				name: "main",
				key: PANEL_ID,
				locale: NS,
				inject: () => injected
			}, TempDirsPage));
			ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
				name: "sidebar.panellist",
				id: PANEL_ID,
				order: 12,
				locale: NS,
				label: () => t("panel"),
				inject: () => injected
			}, TempDirsIcon));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map