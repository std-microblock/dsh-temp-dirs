/** End-to-end smoke test for TempDirManager in a disposable temporary workspace. */
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { TempDirManager } from '../src/manager.ts'

const base = await mkdtemp(join(tmpdir(), 'dsh-temp-dirs-smoke-'))
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' })

try {
  const settings = {
    roots: [join(base, 'a'), join(base, 'b')],
    maxTotalGB: 0,
    maxIdleDays: 0,
    autoClean: false,
    protectMinutes: 0,
  }
  const m = new TempDirManager(() => settings, { warn: console.warn, info: console.info })

  const one = await m.create({ purpose: 'Build output 测试', sessionId: 's1' })
  const two = await m.create({ root: settings.roots[1], purpose: 'second' })
  console.log('created', one, two)
  await writeFile(join(one, 'big.bin'), Buffer.alloc(3 * 1024 * 1024))
  await mkdir(join(two, 'nested', 'deep'), { recursive: true })
  await writeFile(join(two, 'nested', 'deep', 'f.txt'), 'x'.repeat(1000))

  // a worktree inside `two`
  const repo = join(base, 'repo')
  await mkdir(repo, { recursive: true })
  git(repo, 'init', '-q')
  git(repo, '-c', 'user.name=Temp Dirs Smoke', '-c', 'user.email=smoke@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'init')
  git(repo, 'worktree', 'add', '-q', join(two, 'wt'))

  await m.scan({ autoClean: false })
  let state = await m.state()
  for (const d of state.dirs) console.log(d.name, d.bytes, d.files, d.worktree, d.purpose)
  console.log('total', state.totalBytes, 'roots', state.roots.map(r => [r.path, r.volume, r.count, r.free > 0]))
  console.log('drives', state.drives.map(d => `${d.mount} ${d.suggested}`))

  try { m.resolveRoot(join(base, 'not-a-configured-root')) } catch (e) { console.log('expected error:', (e as Error).message) }

  // LRU: limit below total, oldest first -> `one` (3MB) is older use? touch `one` so `two` is LRU
  await new Promise(resolve => setTimeout(resolve, 30))
  await m.touch(join(one, 'big.bin'))
  settings.maxTotalGB = 2.5 / 1024 // 2.5 MiB
  await m.setPinned(one, false)
  let report = await m.clean('lru')
  console.log('lru report', report)
  state = await m.state()
  console.log('after lru', state.dirs.map(d => d.name))
  console.log('worktrees after:', execFileSync('git', ['worktree', 'list'], { cwd: repo }).toString().trim())

  await m.setPinned(one, true)
  report = await m.clean('all')
  console.log('clean all with pin', report.removed, (await m.state()).dirs.map(d => [d.name, d.pinned]))
  report = await m.remove([one])
  console.log('remove pinned explicitly', report.removed, await readdir(settings.roots[0]!))
  m.dispose()
} finally {
  await rm(base, { recursive: true, force: true })
}
