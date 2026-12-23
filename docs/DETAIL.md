Temp folders gives agents a managed place for scratch work. When an agent needs throwaway scripts, downloads, intermediate files, build output, or a git worktree, the bundled `temp_dir` tool creates it under roots you control instead of cluttering the workspace or the system temp folder. The Temp folders panel shows where that space is going and keeps it tidy.

![Temp folders panel showing usage, the folder list, and automatic cleanup controls](images/preview.svg)

## What the agent does

The plugin adds a `temp_dir` tool with three actions. `create` makes a fresh empty folder and accepts an optional purpose and root; `list` shows the folders created by the current session and the configured roots; `remove` deletes one managed folder, including its git worktree administration entry. The plugin also guides the model to keep scratch work in these folders. On a machine with several roots, an agent can pick the drive that also holds its repository so worktrees and hard links stay on the same volume.

## What you see

Open **Temp folders** from the sidebar. The summary at the top shows the total space used against the configured limit, the number of managed folders, and when the last scan finished. The **Locations** section lists each configured root with its free space and managed usage. The first root is the default; other drives and custom absolute paths can be added, reordered to the front, or removed. Removing a location stops managing its folders but does not delete them.

The **Folders** section lists the managed folders with their purpose, path, size, and last use. Folders used recently or pinned are labeled, and worktree folders carry a `worktree` tag. From a row you can copy its path, open the session that created it, pin or unpin it, or delete it after confirming. Deleting a folder permanently removes its contents.

## Automatic cleanup

Cleanup is least-recently-used first. A background scan measures sizes every 30 minutes by default. With **Clean automatically** on, folders idle longer than the idle-day limit are removed, then the oldest folders are removed until total usage is within the size limit. Pinned folders and folders used inside the protection window are skipped. The panel exposes **Total size limit**, **Idle days**, and **Protection window**; setting a numeric limit to `0` disables that rule.

Use **Rescan** to refresh sizes without cleaning. **Clean to the limit**, **Clean idle**, and **Clean all** run cleanup immediately; **Clean all** removes every unpinned folder, including recently used ones, after a confirmation that cannot be undone.

## Configuration

The defaults live in the profile's `cordis.patch.yml` under the `temp-dirs` entry. `roots` is the ordered list of absolute roots, `maxTotalGB` defaults to `20`, `maxIdleDays` to `14`, `autoClean` to `true`, and `protectMinutes` to `60`. These are live-editable from the panel. The only file-only setting is `scanIntervalMinutes`, the minutes between background scans (default `30`).
