/** Browser half: the Temp folders main panel and its sidebar entry. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import { CHANNEL, METHODS, type TempSettings } from '../protocol.ts'
import { en, NS, zh } from './locales.ts'
import { createTempDirsSource } from './store.ts'
import { styles } from './styles.ts'
import { TempDirsIcon, TempDirsPage, type TempDirsInjected } from './TempDirsPage.tsx'

const PANEL_ID = 'temp-dirs' as MainPanelId

/** Services read by the contributions. */
export const inject = ['slots', 'locale', 'connection', 'uiWorkspace', 'sessions', 'workspaces']

/**
 * Register the panel and its sidebar entry.
 * @param ctx - browser plugin context.
 */
export function apply(ctx: Context): void {
  const connection = ctx.get('connection') as ConnectionHandle
  ctx.effect(() => ctx.locale.register(NS, { zh, en }))
  const t = ctx.locale.bind(NS)
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.dshTempDirs = ''
    style.textContent = styles
    document.head.append(style)
    return () => style.remove()
  })

  const call = async (method: string, payload: unknown) => {
    const result = await connection.rpc.call(CHANNEL, method, payload)
    if (!result.ok) throw new Error(result.error.message)
    return result.value
  }
  const temp = createTempDirsSource(call, METHODS.state)
  const canOpenSession = (id: string) => {
    const sessions = ctx.sessions.list.getSnapshot()
    const workspaces = ctx.workspaces.list.getSnapshot()
    if (workspaces.state === 'error' || sessions.phase === 'pending' || workspaces.phase === 'pending') return false
    return !workspaces.archivedSessionIds.includes(id as SessionId) && sessions.ids.includes(id as SessionId)
  }
  const injected: TempDirsInjected = {
    hooks: { temp },
    rescan: () => { void temp.mutate('rescan', METHODS.rescan, {}) },
    clean: (mode) => { void temp.mutate('clean', METHODS.clean, { mode }) },
    remove: (path) => { void temp.mutate('remove', METHODS.remove, { paths: [path] }) },
    pin: (path, pinned) => { void temp.mutate('pin', METHODS.pin, { path, pinned }) },
    saveSettings: (patch: Partial<TempSettings>) => temp.mutate('config', METHODS.config, { patch }),
    copyPath: (path) => {
      void writeClipboard(path).then((ok) => {
        temp.announce(ok ? { tone: 'info', key: 'copied' } : { tone: 'error', key: 'error', message: path })
      })
    },
    openSession: (id) => { if (canOpenSession(id)) ctx.uiWorkspace.openSession(id as SessionId) },
    canOpenSession,
    dismiss: () => { temp.dismiss() },
    retry: () => { void temp.refresh() },
  }

  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main', key: PANEL_ID, locale: NS, inject: () => injected,
  }, TempDirsPage))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: PANEL_ID, order: 12, locale: NS, label: () => t('panel'), inject: () => injected,
  }, TempDirsIcon))
}
