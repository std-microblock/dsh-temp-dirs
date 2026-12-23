/**
 * Stylesheet injected once per activation. The dynamic Client bundle carries no CSS Modules, so every class is
 * prefixed `dsh-temp-dirs-` and only theme tokens supply color, radius, and motion. Layout follows the host's
 * management pages (Plugins, Tasks): a 960px column, 20px heading, 14px section titles, hairline row dividers.
 */
export const styles = `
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
`
