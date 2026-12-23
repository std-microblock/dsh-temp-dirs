/** Temp folders main panel: usage summary, locations per drive, cleanup policy, and the folder list. */
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import {
  Button, Input, Modal, Switch, Tag,
  IconCopyOutlineRegular, IconFolderCloseRegular, IconFolderOpenOutlineRegular, IconLinkOutlineRegular,
  IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular, IconRefreshOutlineRegular, IconTrashOutlineRegular,
  IconWarningOutlineRegular, StateDot, relativeTime,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { CleanRequest, RootRow, StateResponse, TempDirRow, TempSettings } from '../protocol.ts'
import type { Translate } from './locales.ts'
import type { TempDirsSource } from './store.ts'

/** Sources and actions of the panel. */
export interface TempDirsInjected {
  readonly hooks: { readonly temp: TempDirsSource }
  readonly rescan: () => void
  readonly clean: (mode: CleanRequest['mode']) => void
  readonly remove: (path: string) => void
  readonly pin: (path: string, pinned: boolean) => void
  readonly saveSettings: (patch: Partial<TempSettings>) => Promise<boolean>
  readonly copyPath: (path: string) => void
  readonly openSession: (sessionId: string) => void
  readonly canOpenSession: (sessionId: string) => boolean
  readonly dismiss: () => void
  readonly retry: () => void
}

/** Props of the `main` entry. */
export type TempDirsPageProps = PropsRuntime<'main'> & InjectFace<TempDirsInjected> & { t: Translate }
/** Props of the `sidebar.panellist` entry. */
export type TempDirsIconProps = PropsRuntime<'sidebar.panellist'> & InjectFace<TempDirsInjected>

const GIB = 1024 ** 3

/**
 * Compact byte text in binary units.
 * @param bytes - byte count.
 * @returns text such as `1.4 GB`.
 */
export function bytesText(bytes: number): string {
  if (bytes < 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++ }
  return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

function timeLabel(at: number, t: Translate): string {
  const { unit, n } = relativeTime(at, Date.now())
  return t(`time.${unit}`, { n })
}

/**
 * Sidebar glyph; a red dot marks usage over the size limit.
 * @param props - requested size and the state source.
 * @returns the decorative icon.
 */
export function TempDirsIcon({ size, useTemp }: TempDirsIconProps) {
  const over = useTemp(value => value.data !== undefined && value.data.settings.maxTotalGB > 0
    && value.data.totalBytes > value.data.settings.maxTotalGB * GIB)
  return <span className="dsh-temp-dirs-panel-icon">
    <IconFolderOpenOutlineRegular size={size} />
    {over && <span className="dsh-temp-dirs-alert-dot" aria-hidden="true" />}
  </span>
}

/** Number field that commits on blur or Enter. */
function NumberField({ value, unit, label, disabled, onCommit }: {
  value: number; unit: string; label: string; disabled: boolean; onCommit: (next: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => { setDraft(String(value)) }, [value])
  const commit = () => {
    const next = Number(draft)
    if (draft.trim() === '' || !Number.isFinite(next) || next < 0) { setDraft(String(value)); return }
    if (next !== value) onCommit(next)
  }
  return <span className="dsh-temp-dirs-number">
    <Input className="dsh-temp-dirs-number-input" type="number" min={0} inputMode="decimal" aria-label={label} value={draft}
      disabled={disabled} onChange={event => { setDraft(event.target.value) }} onBlur={commit}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') event.currentTarget.blur() }} />
    <span className="dsh-temp-dirs-number-unit">{unit}</span>
  </span>
}

/** One configuration line. */
function Line({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <div className="dsh-temp-dirs-line">
    <div className="dsh-temp-dirs-line-text">
      <div className="dsh-temp-dirs-line-title">{title}</div>
      {description !== undefined && <div className="dsh-temp-dirs-line-description">{description}</div>}
    </div>
    <div className="dsh-temp-dirs-line-control">{children}</div>
  </div>
}

function isAbsolutePath(path: string, platform: string): boolean {
  return platform === 'win32' ? /^[a-z]:[\\/]/i.test(path) || /^\\\\/.test(path) : path.startsWith('/')
}

function samePath(a: string, b: string, platform: string): boolean {
  const norm = (value: string) => {
    const trimmed = value.replace(/[\\/]+$/, '')
    return platform === 'win32' ? trimmed.replaceAll('/', '\\').toLowerCase() : trimmed
  }
  return norm(a) === norm(b)
}

/** Locations section. */
function Roots({ data, busy, t, saveSettings }: {
  data: StateResponse; busy: boolean; t: Translate; saveSettings: TempDirsInjected['saveSettings']
}) {
  const [custom, setCustom] = useState('')
  const [error, setError] = useState<string | undefined>()
  const roots = data.settings.roots
  const save = (next: readonly string[]) => { void saveSettings({ roots: [...next] }) }
  const add = (path: string) => {
    const value = path.trim()
    if (!isAbsolutePath(value, data.platform)) { setError(t('roots.invalid')); return }
    if (roots.some(root => samePath(root, value, data.platform))) { setError(t('roots.duplicate')); return }
    setError(undefined)
    setCustom('')
    save([...roots, value])
  }
  const volumes = new Set(data.roots.map(root => root.volume))
  const freeDrives = data.drives.filter(drive => !volumes.has(data.platform === 'win32' ? drive.mount.slice(0, 2).toUpperCase() : drive.mount))
  return <section className="dsh-temp-dirs-section" aria-labelledby="dsh-temp-dirs-roots">
    <h2 id="dsh-temp-dirs-roots" className="dsh-temp-dirs-section-heading">{t('roots.title')}</h2>
    <p className="dsh-temp-dirs-section-description">{t('roots.description')}</p>
    <ul className="dsh-temp-dirs-roots">
      {data.roots.map((root: RootRow, index) => {
        const ratio = root.total > 0 ? Math.min(1, (root.total - root.free) / root.total) : 0
        return <li key={root.path} className="dsh-temp-dirs-root">
          <span className="dsh-temp-dirs-drive" aria-hidden="true">{root.volume}</span>
          <span className="dsh-temp-dirs-root-main">
            <span className="dsh-temp-dirs-root-path">
              <span className="dsh-temp-dirs-ellipsis" title={root.path}>{root.path}</span>
              {index === 0 && <Tag tone="solid">{t('roots.default')}</Tag>}
              {!root.exists && <Tag>{t('roots.missing')}</Tag>}
            </span>
            <span className="dsh-temp-dirs-root-meter" aria-hidden="true"><span style={{ width: `${ratio * 100}%` }} /></span>
            <span className="dsh-temp-dirs-root-meta">
              {root.total > 0 && <span>{t('roots.space', { free: bytesText(root.free), total: bytesText(root.total) })}</span>}
              <span>{t('roots.usage', { count: root.count, size: bytesText(root.used) })}</span>
            </span>
          </span>
          <span className="dsh-temp-dirs-root-actions">
            {index > 0 && <Button size="sm" variant="ghost" disabled={busy}
              onClick={() => { save([root.path, ...roots.filter((_, i) => i !== index)]) }}>{t('roots.makeDefault')}</Button>}
            <button type="button" className="dsh-temp-dirs-icon-button" disabled={busy || roots.length <= 1}
              aria-label={roots.length <= 1 ? t('roots.removeLast') : t('roots.remove')} title={roots.length <= 1 ? t('roots.removeLast') : `${t('roots.remove')} — ${t('roots.removeNote')}`}
              onClick={() => { save(roots.filter((_, i) => i !== index)) }}>
              <IconTrashOutlineRegular size={16} />
            </button>
          </span>
        </li>
      })}
    </ul>
    <div className="dsh-temp-dirs-add">
      {freeDrives.length > 0 && <div className="dsh-temp-dirs-add-drives" role="group" aria-label={t('roots.add')}>
        {freeDrives.map(drive => <Button key={drive.mount} size="sm" variant="outline" disabled={busy}
          icon={<IconPlusOutlineRegular size={14} />} title={drive.suggested}
          onClick={() => { add(drive.suggested) }}>
          {t('roots.addDrive', { drive: data.platform === 'win32' ? drive.mount.slice(0, 2) : drive.mount })}
          <span className="dsh-temp-dirs-add-free">{bytesText(drive.free)}</span>
        </Button>)}
      </div>}
      <form className="dsh-temp-dirs-add-custom" onSubmit={(event) => { event.preventDefault(); add(custom) }}>
        <Input className="dsh-temp-dirs-add-input" value={custom} placeholder={t('roots.customPlaceholder')} aria-label={t('roots.custom')}
          icon={<IconFolderCloseRegular size={16} />} disabled={busy}
          onChange={(event) => { setCustom(event.target.value); setError(undefined) }} />
        <Button type="submit" size="sm" variant="outline" disabled={busy || custom.trim() === ''}>{t('roots.addButton')}</Button>
      </form>
      {error !== undefined && <p className="dsh-temp-dirs-field-error" role="alert">{error}</p>}
    </div>
  </section>
}

/** Cleanup policy section. */
function Policy({ settings, busy, t, saveSettings }: {
  settings: TempSettings; busy: boolean; t: Translate; saveSettings: TempDirsInjected['saveSettings']
}) {
  return <section className="dsh-temp-dirs-section" aria-labelledby="dsh-temp-dirs-policy">
    <h2 id="dsh-temp-dirs-policy" className="dsh-temp-dirs-section-heading">{t('clean.title')}</h2>
    <p className="dsh-temp-dirs-section-description">{t('clean.description')}</p>
    <div className="dsh-temp-dirs-lines">
      <Line title={t('clean.auto')} description={t('clean.autoDescription')}>
        <Switch checked={settings.autoClean} label={t('clean.auto')} disabled={busy}
          onChange={(next) => { void saveSettings({ autoClean: next }) }} />
      </Line>
      <Line title={t('clean.maxTotal')} description={t('clean.maxTotalDescription')}>
        <NumberField value={settings.maxTotalGB} unit={t('unit.gb')} label={t('clean.maxTotal')} disabled={busy}
          onCommit={(next) => { void saveSettings({ maxTotalGB: next }) }} />
      </Line>
      <Line title={t('clean.maxIdle')} description={t('clean.maxIdleDescription')}>
        <NumberField value={settings.maxIdleDays} unit={t('unit.days')} label={t('clean.maxIdle')} disabled={busy}
          onCommit={(next) => { void saveSettings({ maxIdleDays: next }) }} />
      </Line>
      <Line title={t('clean.protect')} description={t('clean.protectDescription')}>
        <NumberField value={settings.protectMinutes} unit={t('unit.minutes')} label={t('clean.protect')} disabled={busy}
          onCommit={(next) => { void saveSettings({ protectMinutes: next }) }} />
      </Line>
    </div>
  </section>
}

/** One folder row. */
function DirRow({ row, busy, multiRoot, t, actions }: {
  row: TempDirRow; busy: boolean; multiRoot: boolean; t: Translate
  actions: Pick<TempDirsInjected, 'pin' | 'copyPath' | 'openSession' | 'canOpenSession'> & { askRemove: (row: TempDirRow) => void }
}) {
  const sessionOpenable = row.sessionId !== undefined && actions.canOpenSession(row.sessionId)
  return <li className="dsh-temp-dirs-row" data-pinned={row.pinned || undefined}>
    <span className="dsh-temp-dirs-row-glyph" aria-hidden="true"><IconFolderCloseRegular size={16} /></span>
    <span className="dsh-temp-dirs-row-main">
      <span className="dsh-temp-dirs-row-title">
        <span className="dsh-temp-dirs-ellipsis" title={row.path}>{row.purpose ?? row.name}</span>
        {row.worktree && <Tag>{t('dirs.worktree')}</Tag>}
        {row.pinned && <Tag>{t('dirs.pinned')}</Tag>}
        {!row.pinned && row.protected && <Tag>{t('dirs.protected')}</Tag>}
      </span>
      <span className="dsh-temp-dirs-row-path" title={row.path}>{multiRoot ? row.path : row.name}</span>
    </span>
    <span className="dsh-temp-dirs-row-meta">
      <span>{row.bytes < 0 ? t('dirs.pending') : bytesText(row.bytes)}</span>
      <time dateTime={new Date(row.lastUsedAt).toISOString()}>{timeLabel(row.lastUsedAt, t)}</time>
    </span>
    <span className="dsh-temp-dirs-row-actions">
      {sessionOpenable && <button type="button" className="dsh-temp-dirs-icon-button" aria-label={t('dirs.openSession')} title={t('dirs.openSession')}
        onClick={() => { actions.openSession(row.sessionId as string) }}><IconLinkOutlineRegular size={16} /></button>}
      <button type="button" className="dsh-temp-dirs-icon-button" aria-label={t('dirs.copy')} title={t('dirs.copy')}
        onClick={() => { actions.copyPath(row.path) }}><IconCopyOutlineRegular size={16} /></button>
      <button type="button" className="dsh-temp-dirs-icon-button" aria-pressed={row.pinned} disabled={busy}
        aria-label={row.pinned ? t('dirs.unpin') : t('dirs.pin')} title={row.pinned ? t('dirs.unpin') : t('dirs.pin')}
        onClick={() => { actions.pin(row.path, !row.pinned) }}>
        {row.pinned ? <IconPinFillRegular size={16} /> : <IconPinOutlineRegular size={16} />}
      </button>
      <button type="button" className="dsh-temp-dirs-icon-button" data-tone="danger" disabled={busy}
        aria-label={t('dirs.remove')} title={t('dirs.remove')} onClick={() => { actions.askRemove(row) }}>
        <IconTrashOutlineRegular size={16} />
      </button>
    </span>
  </li>
}

type Confirm = { kind: 'all' } | { kind: 'remove'; row: TempDirRow }

/**
 * Render the panel.
 * @param props - sources, actions, and copy.
 * @returns the page.
 */
export function TempDirsPage(props: TempDirsPageProps) {
  const { useTemp, t } = props
  const snapshot = useTemp(value => value)
  const [filter, setFilter] = useState<'all' | 'pinned'>('all')
  const [confirm, setConfirm] = useState<Confirm | undefined>()
  const data = snapshot.data
  const busy = snapshot.busy !== undefined
  const rows = useMemo(() => (data?.dirs ?? []).filter(row => filter === 'all' || row.pinned), [data, filter])
  const notice = snapshot.notice
  useEffect(() => {
    if (notice === undefined || notice.tone === 'error') return
    const timer = setTimeout(() => { props.dismiss() }, 6000)
    return () => { clearTimeout(timer) }
  }, [notice?.id])

  const cleanable = (data?.dirs ?? []).filter(row => !row.pinned)
  const limit = (data?.settings.maxTotalGB ?? 0) * GIB
  const ratio = data === undefined || limit <= 0 ? 0 : Math.min(1, data.totalBytes / limit)
  const over = data !== undefined && limit > 0 && data.totalBytes > limit

  const noticeText = notice === undefined ? undefined
    : notice.key === 'copied' ? t('dirs.copied')
    : notice.key === 'error' ? t('error.generic', { message: notice.message ?? '' })
    : notice.report === undefined ? undefined
    : [notice.report.removed > 0 ? t('report.removed', { count: notice.report.removed, size: bytesText(notice.report.freedBytes) }) : t('report.nothing'),
      notice.report.failed.length > 0 ? t('report.failed', { count: notice.report.failed.length }) : undefined].filter(Boolean).join(' · ')

  return <section className="dsh-temp-dirs-page" aria-label={t('page.title')}>
    <div className="dsh-temp-dirs-scroll">
      <div className="dsh-temp-dirs-content">
        <header className="dsh-temp-dirs-heading">
          <div className="dsh-temp-dirs-heading-text">
            <h1>{t('page.title')}</h1>
            <p>{t('page.description')}</p>
          </div>
          {data !== undefined && <div className="dsh-temp-dirs-heading-actions">
            <Button size="sm" variant="outline" disabled={busy || data.scanning}
              icon={data.scanning ? <StateDot state="ongoing" /> : <IconRefreshOutlineRegular size={16} />}
              onClick={() => { props.rescan() }}>{data.scanning ? t('action.scanning') : t('action.rescan')}</Button>
            <Button size="sm" variant="outline" disabled={busy || data.settings.maxTotalGB <= 0}
              onClick={() => { props.clean('lru') }}>{t('action.cleanLru')}</Button>
            <Button size="sm" variant="outline" disabled={busy || data.settings.maxIdleDays <= 0}
              onClick={() => { props.clean('idle') }}>{t('action.cleanIdle')}</Button>
            <Button size="sm" variant="outline" disabled={busy || cleanable.length === 0} icon={<IconTrashOutlineRegular size={16} />}
              onClick={() => { setConfirm({ kind: 'all' }) }}>{t('action.cleanAll')}</Button>
          </div>}
        </header>

        {noticeText !== undefined && <div className="dsh-temp-dirs-notice" data-tone={notice?.tone} role={notice?.tone === 'error' ? 'alert' : 'status'}>
          {notice?.tone === 'error' && <IconWarningOutlineRegular size={16} />}
          <p>{noticeText}</p>
          <button type="button" className="dsh-temp-dirs-notice-close" aria-label={t('confirm.close')} onClick={() => { props.dismiss() }}>×</button>
        </div>}

        {snapshot.status === 'loading' && data === undefined && <div className="dsh-temp-dirs-empty" role="status" aria-label={t('page.loading')}>
          <StateDot state="ongoing" />
        </div>}
        {snapshot.status === 'error' && data === undefined && <div className="dsh-temp-dirs-empty">
          <IconWarningOutlineRegular size={24} className="dsh-temp-dirs-empty-glyph" />
          <p role="alert">{t('page.error')}</p>
          <Button variant="outline" className="dsh-temp-dirs-empty-action" onClick={() => { props.retry() }}>{t('page.retry')}</Button>
        </div>}

        {data !== undefined && <>
          <div className="dsh-temp-dirs-summary" data-over={over || undefined}>
            <div className="dsh-temp-dirs-summary-figures">
              <span className="dsh-temp-dirs-summary-label">{t('summary.used')}</span>
              <span className="dsh-temp-dirs-summary-value">{bytesText(data.totalBytes)}</span>
              <span className="dsh-temp-dirs-summary-limit">
                {limit > 0 ? t('summary.limit', { limit: bytesText(limit) }) : t('summary.noLimit')}
                {over && <> · <span className="dsh-temp-dirs-over">{t('summary.over')}</span></>}
              </span>
            </div>
            {limit > 0 && <div className="dsh-temp-dirs-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}
              aria-label={t('summary.used')}><span style={{ width: `${ratio * 100}%` }} /></div>}
            <div className="dsh-temp-dirs-summary-meta">
              <span>{t('summary.count', { count: data.dirs.length })}</span>
              <span>{data.lastScanAt === undefined ? t('summary.neverScanned') : t('summary.scannedAt', { time: timeLabel(data.lastScanAt, t) })}</span>
            </div>
          </div>

          <Roots data={data} busy={busy} t={t} saveSettings={props.saveSettings} />
          <Policy settings={data.settings} busy={busy} t={t} saveSettings={props.saveSettings} />

          <section className="dsh-temp-dirs-section" aria-labelledby="dsh-temp-dirs-list">
            <div className="dsh-temp-dirs-section-head">
              <h2 id="dsh-temp-dirs-list" className="dsh-temp-dirs-section-heading">{t('dirs.title')}</h2>
              <div className="dsh-temp-dirs-filters" role="group">
                {(['all', 'pinned'] as const).map(value => <button key={value} type="button" className="dsh-temp-dirs-filter"
                  aria-pressed={filter === value} onClick={() => { setFilter(value) }}>
                  {t(value === 'all' ? 'dirs.filterAll' : 'dirs.filterPinned')}
                </button>)}
              </div>
            </div>
            {rows.length === 0
              ? <div className="dsh-temp-dirs-empty" role="status">
                <IconFolderOpenOutlineRegular size={24} className="dsh-temp-dirs-empty-glyph" />
                <p>{t('dirs.empty')}</p>
              </div>
              : <ul className="dsh-temp-dirs-rows" aria-busy={data.scanning}>
                {rows.map(row => <DirRow key={row.path} row={row} busy={busy} multiRoot={data.roots.length > 1} t={t}
                  actions={{ pin: props.pin, copyPath: props.copyPath, openSession: props.openSession, canOpenSession: props.canOpenSession,
                    askRemove: (target) => { setConfirm({ kind: 'remove', row: target }) } }} />)}
              </ul>}
          </section>
        </>}
      </div>
    </div>
    <Modal open={confirm !== undefined} onClose={() => { setConfirm(undefined) }}
      title={confirm?.kind === 'remove' ? t('confirm.removeTitle') : t('confirm.allTitle')}
      closeLabel={t('confirm.close')}
      description={confirm === undefined ? '' : confirm.kind === 'remove'
        ? t('confirm.removeDescription', { path: confirm.row.path, size: bytesText(confirm.row.bytes) })
        : t('confirm.allDescription', { count: cleanable.length, size: bytesText(cleanable.reduce((sum, row) => sum + Math.max(0, row.bytes), 0)) })}
      footer={<div className="dsh-temp-dirs-modal-footer">
        <Button variant="outline" onClick={() => { setConfirm(undefined) }}>{t('confirm.cancel')}</Button>
        <Button variant="primary" data-modal-autofocus className="dsh-temp-dirs-danger" onClick={() => {
          const current = confirm
          setConfirm(undefined)
          if (current?.kind === 'remove') props.remove(current.row.path)
          else props.clean('all')
        }}>{t('confirm.confirm')}</Button>
      </div>} />
  </section>
}
