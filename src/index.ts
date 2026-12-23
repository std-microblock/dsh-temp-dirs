/**
 * Temp-dirs Host plugin: a `temp_dir` tool and prompt guidance that route scratch work into managed directories,
 * periodic size scans with LRU cleanup, and the RPC routes behind the Temp folders panel.
 */
import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-config-editor'
import { clientRequestSchema, transportError } from '@deepseek-ai/dsh-client-connection'
import type { ConnectionRpcHandler } from '@deepseek-ai/dsh-client-connection'
import { z as zod } from 'zod'
import { defaultRoot } from './fsops.ts'
import { TempDirManager } from './manager.ts'
import { CHANNEL, METHODS, type CleanReport, type MutationResponse, type TempDirRow, type TempSettings } from './protocol.ts'

export type * from './protocol.ts'

/** Plugin configuration; every user-facing field is live-editable from the panel. */
export interface Config {
  roots: Volatile<string[]>
  maxTotalGB: Volatile<number>
  maxIdleDays: Volatile<number>
  autoClean: Volatile<boolean>
  protectMinutes: Volatile<number>
  scanIntervalMinutes: number
}

/** Validated configuration. */
export const Config = z.object({
  roots: z.array(z.string()).default([defaultRoot()]).volatile()
    .description('Absolute directories that hold temp folders, one per drive as needed. The first is the default.'),
  maxTotalGB: z.number().min(0).default(20).volatile()
    .description('Total size limit in GiB across every root; least recently used folders are removed above it. 0 disables.'),
  maxIdleDays: z.number().min(0).default(14).volatile()
    .description('Folders unused for this many days are removed. 0 disables.'),
  autoClean: z.boolean().default(true).volatile().description('Clean automatically after each periodic scan.'),
  protectMinutes: z.number().min(0).default(60).volatile()
    .description('Folders used within this many minutes are never cleaned automatically.'),
  scanIntervalMinutes: z.number().min(1).default(30).description('Minutes between background size scans.'),
})

/** Required services. */
export const inject = ['tools', 'systemPrompt']

const GUIDANCE = `# Temporary directories

When work needs scratch space and the user has not said where it goes, call \`temp_dir\` (action \`create\`) and put it in the returned directory instead of the workspace, the system temp folder, or an improvised path. This covers throwaway or helper scripts, downloads, generated or intermediate files, extracted archives, logs, build/test output, experiment clones, and \`git worktree\` checkouts. Reuse one directory for related work in a task; use \`list\` to find directories this session already created.

Roots may sit on several drives. Pass \`root\` (a drive letter or a listed root) on the same volume as the source when hard links, cheap moves/renames, or \`git worktree add\` next to a repository matter; otherwise omit it.

These directories are deleted automatically in least-recently-used order. Never leave a deliverable only there: anything the user should keep goes where they asked or into the workspace. Remove a directory with action \`remove\` once you are certain it is no longer needed.`

function age(ms: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - ms) / 60_000))
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`
}

function size(bytes: number): string {
  if (bytes < 0) return 'size pending'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++ }
  return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

function describeRow(row: TempDirRow): string {
  return `${row.path} — ${size(row.bytes)}, used ${age(row.lastUsedAt)}${row.purpose ? `, ${row.purpose}` : ''}${row.pinned ? ', pinned' : ''}`
}

function describeReport(report: CleanReport): string {
  const lines = [`Removed ${report.removed}, freed ${size(report.freedBytes)}.`]
  for (const failure of report.failed) lines.push(`Failed: ${failure.path}: ${failure.message}`)
  return lines.join('\n')
}

const removeSchema = zod.object({ paths: zod.array(zod.string().min(1)).min(1).max(500) }).strict()
const cleanSchema = zod.object({ mode: zod.enum(['lru', 'idle', 'all']) }).strict()
const pinSchema = zod.object({ path: zod.string().min(1), pinned: zod.boolean() }).strict()
const createSchema = zod.object({ root: zod.string().optional(), purpose: zod.string().max(200).optional() }).strict()
const configSchema = zod.object({
  patch: zod.object({
    roots: zod.array(zod.string().min(1).max(1000)).max(26).optional(),
    maxTotalGB: zod.number().min(0).max(1_000_000).optional(),
    maxIdleDays: zod.number().min(0).max(36500).optional(),
    autoClean: zod.boolean().optional(),
    protectMinutes: zod.number().min(0).max(100_000).optional(),
  }).strict(),
}).strict()

/**
 * Register the tool, guidance, background scans, and panel routes.
 * @param ctx - plugin context.
 * @param config - validated configuration.
 */
export function apply(ctx: Context, config: Config): void {
  const settings = (): TempSettings => ({
    roots: config.roots.get(),
    maxTotalGB: config.maxTotalGB.get(),
    maxIdleDays: config.maxIdleDays.get(),
    autoClean: config.autoClean.get(),
    protectMinutes: config.protectMinutes.get(),
  })
  const manager = new TempDirManager(settings, {
    warn: message => { ctx.logger.warn(message) },
    info: message => { ctx.logger.info(message) },
  })
  const scan = () => manager.scan().catch((error: unknown) => { ctx.logger.warn(`temp-dirs: scan failed: ${String(error)}`) })

  ctx.effect(() => {
    const first = setTimeout(() => { void scan() }, 5_000)
    const every = setInterval(() => { void scan() }, config.scanIntervalMinutes * 60_000)
    first.unref?.()
    every.unref?.()
    return () => {
      clearTimeout(first)
      clearInterval(every)
      manager.dispose()
    }
  })

  ctx.systemPrompt.section({
    name: 'tool:temp-dir',
    order: ctx.systemPrompt.getSectionOrder('TOOL_REPORT') + 50,
    text: GUIDANCE,
  })

  ctx.tools.register(defineTool({
    name: 'temp_dir',
    description: 'Create, list, or remove managed scratch directories for scripts, intermediate files, downloads, and git worktrees. '
      + 'create returns a new empty directory and the configured roots; list shows this session\'s directories and the roots; '
      + 'remove deletes one managed directory (worktree admin entries included).',
    parameters: {
      action: { type: 'string', required: true, enum: ['create', 'list', 'remove'], description: 'Operation.' },
      purpose: { type: 'string', description: 'create: a few words naming what the directory is for; it becomes part of the name.' },
      root: { type: 'string', description: 'create: a drive letter such as "D" or one of the listed roots; omit for the default root.' },
      path: { type: 'string', description: 'remove: the managed directory to delete.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args, exec) {
      const sessionId = exec.agent?.session.id as string | undefined
      const rootsLine = () => {
        const roots = manager.roots()
        return `Roots: ${roots.map((root, i) => `${root}${i === 0 ? ' (default)' : ''}`).join(', ') || 'none configured'}`
      }
      if (args.action === 'create') {
        const path = await manager.create({ root: args.root, purpose: args.purpose, sessionId })
        return `${path}\n${rootsLine()}`
      }
      if (args.action === 'list') {
        const rows = sessionId === undefined ? [] : await manager.sessionDirs(sessionId)
        const body = rows.length === 0 ? 'This session has no temp directories yet.' : rows.map(describeRow).join('\n')
        return `${body}\n${rootsLine()}`
      }
      if (args.path === undefined || args.path.trim() === '') throw new Error('remove requires path')
      const found = manager.locate(args.path)
      if (found === undefined || found.dir.length !== args.path.trim().replace(/[\\/]+$/, '').length) {
        throw new Error(`${args.path} is not a managed temp directory (a direct child of a temp root)`)
      }
      return describeReport(await manager.remove([found.dir]))
    },
    presentCall: args => ({
      card: 'generic',
      title: args.action === 'create' ? `Create temp directory${args.purpose ? `: ${args.purpose}` : ''}` : args.action === 'list' ? 'List temp directories' : `Remove ${args.path ?? 'temp directory'}`,
      kind: args.action === 'remove' ? 'delete' : args.action === 'list' ? 'read' : 'other',
    }),
  }))

  const saveSettings = async (patch: Partial<TempSettings>) => {
    const editor = ctx.get('configEditor')
    const entry = (ctx.fiber as { entry?: unknown }).entry
    if (editor === undefined || entry === undefined) throw new Error('Configuration cannot be saved in this profile')
    const next: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(patch)) if (value !== undefined) next[key] = value
    if (Array.isArray(next.roots)) next.roots = (next.roots as string[]).map(root => root.trim()).filter(root => root !== '')
    await editor.edit(entry as Parameters<typeof editor.edit>[0], current => ({ ...current, ...next }))
  }

  const handler: ConnectionRpcHandler = async (endpoint, payload) => {
    const ok = (value: unknown) => ({ ok: true as const, value })
    const bad = (message: string) => ({ ok: false as const, error: { code: 'temp-dirs/invalid-request', message, details: {} } })
    const mutation = async (report?: CleanReport, created?: string): Promise<MutationResponse> => ({ state: await manager.state(), report, created })
    switch (endpoint) {
      case METHODS.state:
        return ok(await manager.state())
      case METHODS.rescan:
        await manager.scan({ autoClean: false })
        return ok(await mutation())
      case METHODS.remove: {
        const parsed = removeSchema.safeParse(payload)
        if (!parsed.success) return bad(parsed.error.message)
        return ok(await mutation(await manager.remove(parsed.data.paths)))
      }
      case METHODS.clean: {
        const parsed = cleanSchema.safeParse(payload)
        if (!parsed.success) return bad(parsed.error.message)
        return ok(await mutation(await manager.clean(parsed.data.mode)))
      }
      case METHODS.pin: {
        const parsed = pinSchema.safeParse(payload)
        if (!parsed.success) return bad(parsed.error.message)
        await manager.setPinned(parsed.data.path, parsed.data.pinned)
        return ok(await mutation())
      }
      case METHODS.create: {
        const parsed = createSchema.safeParse(payload)
        if (!parsed.success) return bad(parsed.error.message)
        const path = await manager.create({ root: parsed.data.root, purpose: parsed.data.purpose })
        return ok(await mutation(undefined, path))
      }
      case METHODS.config: {
        const parsed = configSchema.safeParse(payload)
        if (!parsed.success) return bad(parsed.error.message)
        await saveSettings(parsed.data.patch as Partial<TempSettings>)
        // Volatile fields update in place; a root change needs a fresh listing.
        if (parsed.data.patch.roots !== undefined) await manager.scan({ autoClean: false })
        return ok(await mutation())
      }
      default:
        return bad(`unknown endpoint ${endpoint}`)
    }
  }

  ctx.inject(['connection'], (scope) => {
    for (const endpoint of Object.values(METHODS)) {
      scope.connection.fetch.register({
        path: `${CHANNEL}/${endpoint}`, methods: ['POST'], requestBody: 'buffered',
        fetch: async (request) => {
          if (request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
            return new Response(null, { status: 415 })
          }
          let body: unknown
          try {
            body = await request.json()
          } catch {
            return new Response(null, { status: 400 })
          }
          const parsed = clientRequestSchema.safeParse(body)
          if (!parsed.success || parsed.data.method !== endpoint) return new Response(null, { status: 400 })
          const result = await handler(endpoint, parsed.data.payload, request.signal, scope.connection.browserPeer)
            .catch(transportError)
          return Response.json({ type: 'server-response', rpcId: parsed.data.rpcId, result })
        },
      })
    }
  })
}
