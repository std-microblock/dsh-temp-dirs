# dsh-temp-dirs

Managed scratch directories for DSH agents.

- **`temp_dir` tool** — `create` (optional `purpose`, optional `root` = drive letter or a configured root), `list` (this session's folders and the roots), `remove` (one managed folder; git worktree admin entries are removed too).
- **Prompt guidance** — tells the model to put throwaway scripts, intermediate files, downloads, build output, and `git worktree` checkouts in a `temp_dir` folder unless the user names a location, and to pick a root on the same drive when hard links or worktrees need it.
- **Temp folders panel** — a left-sidebar entry next to Plugins / Tasks: total usage against the limit, locations per drive (add a drive with one click, custom paths, default order), cleanup policy, and the folder list (pin, copy path, open the creating session, delete).
- **Cleanup** — background scans every `scanIntervalMinutes`; with `autoClean`, folders idle longer than `maxIdleDays` are removed, then least-recently-used folders until the total is under `maxTotalGB`. Pinned folders and folders used within `protectMinutes` are skipped. Manual actions: clean to the limit, clean idle, clean all (unpinned), delete one.

"Last used" is the later of the recorded use (creation, `touch`) and the newest modification time anywhere inside the folder. Sizes use `lstat` and never follow symlinks or junctions.

Each root keeps `.dsh-temp-index.json` with creation time, purpose, creating session, and pin state. Removing a root from the list does not delete its folders.

## Config

```yaml
- id: temp-dirs
  name: dsh-temp-dirs
  config:
    roots: ['D:\dsh-temp', 'E:\dsh-temp']   # first is the default
    maxTotalGB: 20
    maxIdleDays: 14
    autoClean: true
    protectMinutes: 60
    scanIntervalMinutes: 30
```

All fields except `scanIntervalMinutes` are live and edited from the panel.

## Build

```
pnpm install
pnpm build        # tsdown → lib/index.js (Host) + lib/client.js (Web)
pnpm typecheck
```
