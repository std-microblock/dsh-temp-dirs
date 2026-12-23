/** Polled page state plus the mutations that return fresh state. Created once per activation. */
import type { CleanReport, MutationResponse, StateResponse } from '../protocol.ts'

/** Snapshot read by the page. */
export interface TempDirsSnapshot {
  readonly status: 'loading' | 'ready' | 'error'
  readonly data: StateResponse | undefined
  /** Name of the mutation in flight, if any. */
  readonly busy: string | undefined
  /** Latest mutation outcome to announce. */
  readonly notice: Notice | undefined
}

/** Transient message under the heading. */
export interface Notice {
  readonly id: number
  readonly tone: 'info' | 'error'
  readonly key: 'report' | 'error' | 'copied'
  readonly report?: CleanReport | undefined
  readonly message?: string | undefined
}

/** Store and actions. */
export interface TempDirsSource {
  getSnapshot(): TempDirsSnapshot
  subscribe(listener: () => void): () => void
  refresh(): Promise<void>
  /**
   * Run a mutation and adopt its state.
   * @param name - busy label.
   * @param method - RPC endpoint.
   * @param payload - request body.
   * @returns whether it succeeded.
   */
  mutate(name: string, method: string, payload: unknown): Promise<boolean>
  /** @param notice - message to show. */
  announce(notice: Omit<Notice, 'id'>): void
  dismiss(): void
}

const IDLE_POLL_MS = 15_000
const SCAN_POLL_MS = 1_500

/**
 * Create the page source; it polls only while subscribed and the page is visible.
 * @param call - performs one RPC and returns its value or throws.
 * @returns the source.
 */
export function createTempDirsSource(call: (method: string, payload: unknown) => Promise<unknown>, stateMethod: string): TempDirsSource {
  let snapshot: TempDirsSnapshot = { status: 'loading', data: undefined, busy: undefined, notice: undefined }
  const listeners = new Set<() => void>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let inflight: Promise<void> | undefined
  let noticeId = 0
  const publish = (next: Partial<TempDirsSnapshot>) => {
    snapshot = { ...snapshot, ...next }
    for (const listener of [...listeners]) listener()
  }
  const schedule = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (listeners.size === 0) return
    timer = setTimeout(() => {
      timer = undefined
      if (document.visibilityState === 'visible') void refresh()
      else schedule()
    }, snapshot.data?.scanning === true ? SCAN_POLL_MS : IDLE_POLL_MS)
  }
  const refresh = (): Promise<void> => {
    inflight ??= (async () => {
      try {
        publish({ status: 'ready', data: await call(stateMethod, {}) as StateResponse })
      } catch {
        publish({ status: 'error' })
      }
    })().finally(() => {
      inflight = undefined
      schedule()
    })
    return inflight
  }
  const announce = (notice: Omit<Notice, 'id'>) => { publish({ notice: { ...notice, id: ++noticeId } }) }
  const onVisible = () => { if (document.visibilityState === 'visible') void refresh() }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      if (listeners.size === 1) {
        window.addEventListener('focus', onVisible)
        document.addEventListener('visibilitychange', onVisible)
        void refresh()
      }
      return () => {
        if (!listeners.delete(listener) || listeners.size > 0) return
        window.removeEventListener('focus', onVisible)
        document.removeEventListener('visibilitychange', onVisible)
        if (timer !== undefined) clearTimeout(timer)
        timer = undefined
      }
    },
    refresh,
    async mutate(name, method, payload) {
      publish({ busy: name })
      try {
        const value = await call(method, payload) as MutationResponse
        publish({ status: 'ready', data: value.state, busy: undefined })
        if (value.report !== undefined) announce({ tone: value.report.failed.length > 0 ? 'error' : 'info', key: 'report', report: value.report })
        schedule()
        return true
      } catch (error: unknown) {
        publish({ busy: undefined })
        announce({ tone: 'error', key: 'error', message: error instanceof Error ? error.message : String(error) })
        return false
      }
    },
    announce,
    dismiss: () => { publish({ notice: undefined }) },
  }
}
