# gamelibio

## 0.1.0

### Minor Changes

- **Breaking:** Edit sessions are only written when you call `commit()`, and only have the changes made with their methods.
  
  Before, `await using` wrote them when leaving the scope, even if the code inside had failed halfway. If you use `await using collections = await steam.collections.edit()`, change it to `const` and call `await collections.commit()` at the end.
  
  Changing the objects from `shortcuts()` or `rawCollections()` was saved too. Now they are frozen, so it throws. Use the methods of the editor, such as `update()`. To change the data yourself, start from `shortcuts.list()` or `collections.raw()`, and write it with `writeShortcuts()` or `writeRawCollections()`.
  
  The types are read-only too, so TypeScript doesn't let you pass those objects to functions such as `stringifyShortcuts()` or `diffCollectionChanges()`. Use the `diff()` of the editor, or the same `list()` and `raw()`.
  
  TypeScript reports an error in almost every place to change.
  
  You can also keep editing after a commit and commit again, which lost the new edits before. A commit without changes writes nothing. If the file changed since the session started, the edits are applied to the new contents instead of overwriting them.
- Exporting and importing collections keeps the filters of dynamic collections. They were imported as empty normal collections before. The filters are also available as `filterSpec`, and `writeCollections()` saves them. It keeps the current ones if an object doesn't have that property, and removes them if it's `undefined`.
  
  Importing several dynamic collections with the same name and different filters throws.
- **Breaking:** Writes throw if the file, or one of the user's folders in `userdata`, is a link. A link to the folder of another user changed the files of that user, and a file that was a link was replaced by a normal one. Links to the Steam folder itself still work.
- Everything can now be imported from `gamelibio`, which was empty before. `gamelibio/steam` still works.
- **Breaking:** Node.js 22.12 or later is now required. Before, the package didn't say which versions it works with.
- **Breaking:** Restoring a backup is now as safe as any other write. It throws a `SteamRunningError` if Steam is running, makes a backup of the file it replaces, and rejects files that are not backups or where nothing can be read. If only some entries are damaged, they are restored and each one is reported as a process warning, or to `onSkipped`.
  
  If you restore while Steam is running on purpose, pass `{ guardSteamProcess: false }`. The `backupPath` in the result is now the new backup, not the one you restored. Restoring the latest backup twice brings you back to where you were.
- **Breaking:** `installedApps()`, `shortcuts.list()` and `libraryCache.list()` now skip the entries they can't read, instead of failing because of one damaged file. The lower-level functions do the same.
  
  Each skipped entry is reported as a process warning. Pass `onSkipped` to `SteamClient`, or to the function, to handle them yourself. Shortcuts that can't be read stay in the file when you write.
  
  Shortcuts without some fields, such as `IsHidden`, are no longer an error. They get the default value. Field names now match in any case, because some files have `appname` instead of `AppName`.
- **Breaking:** `discover()` also finds Steam when it was installed with Flatpak or Snap. If there is another installation too, or a folder left from one, it throws. Pass `rootPath` or `candidates` to choose.
- **Breaking:** Changing a deleted collection throws, instead of having no visible effect. `create()` can reuse its id.
- **Breaking:** `prune()` throws if `keepLatest` isn't a whole number from 0, or if `olderThan` isn't a valid date. `NaN` deleted every backup.
- **Breaking:** Writing shortcuts throws if the file has text that isn't valid UTF-8, or repeated entries. They were changed or lost. Updating or deleting also throws if several shortcuts have the same id.

### Patch Changes

- Stop when a file can't be read. An error of the disk was taken for a missing file, which was then replaced without a backup.
- Import into the live collection when there is a deleted one with the same name. Importing with `"merge"` also keeps the apps removed by hand.
- Save the app ids of shortcuts in collections as unsigned numbers, like Steam does. Adding ids that aren't whole 32-bit numbers throws, instead of ignoring them.
- Make backups safer:
  
  - If making a backup fails halfway, for example because the disk is full, it doesn't leave an incomplete one that would be restored later.
  - Backups and changed files are never more open than the original. A private file became readable by other users. New files are private.
  - `list()`, `restoreLatest()` and `prune()` only use the backups that gamelibio made. Pruning could delete copies that you made by hand and named like `shortcuts.vdf.manual.bak`. You can still restore those by path.
- Keep the apps of every collection when importing several with the same name. Only the last one was kept.
- Detect a running Steam on macOS. Writes went ahead while it was open.
- Fix the types in projects with `"moduleResolution": "nodenext"`. They were `any`, or an error without `skipLibCheck`.
- Reject text with a null character, and numbers that don't fit in 32 bits, when writing shortcuts. The text made the whole file unreadable, and the numbers were saved as different ones.
- Fix writes to the same file at the same time, for example with `Promise.all`. Most of them failed, and the others could undo each other. Now they wait for each other.
- Include PNG screenshots, and leave `createdAt` empty when the date in a file name is impossible.
- Include the docs, the changelog and the TypeScript source in the package.
- Fix `SteamClient.discover()` on Linux when `~/.steam/steam` is a link to `~/.local/share/Steam`. It threw "Multiple Steam roots found".
- Keep the fields of a shortcut that gamelibio doesn't know, such as `FlatpakAppID`, when updating it.
- Throw when creating or changing shortcuts for a user id that doesn't exist, instead of adding a folder for it in `userdata`.
  
  Ids that aren't the number of an account now throw everywhere, also when reading. Before, an empty id used the default user, and `..` led to files outside `userdata`. `users()` doesn't return `0` anymore, because it's not an account.
- Accept unsigned app ids when creating, updating and deleting shortcuts. A shortcut created with one could not be found by the same id after saving it.
- Support users without collections. Reading shortcuts, media and achievements threw "No Steam collection data found", and creating the first collection failed.
- `parseVdf` now throws if a file is cut short or has too many closing braces, instead of returning part of the data. It also reads keys and values without quotes, and tabs written as `\t`.

## 0.0.3

### Patch Changes

- Changed high-level APIs that accept optional user selection to take one options object with `userId` inside it. This is a breaking TypeScript signature change for calls that passed `userId` as a separate positional argument.

  Affected signatures:

  - `SteamClient.writeCollections(collections, options?)`
  - `SteamClient.writeRawCollections(namespace, options?)`
  - `SteamClient.resolveUserId(options?)`
  - `SteamClient.readCollections(options?)`
  - `SteamClient.rawCollections(options?)`
  - `SteamCollectionsApi.list(options?)`
  - `SteamCollectionsApi.raw(options?)`
  - `SteamCollectionsApi.export(options?)`
  - `SteamCollectionsApi.import(data, options?)`
  - `SteamCollectionsApi.create(input, options?)`
  - `SteamCollectionsApi.rename(collectionRef, name, options?)`
  - `SteamCollectionsApi.delete(collectionRef, options?)`
  - `SteamCollectionsApi.addApps(collectionRef, appIds, options?)`
  - `SteamCollectionsApi.removeApps(collectionRef, appIds, options?)`
  - `SteamCollectionsApi.batch(edit, options?)`
  - `SteamCollectionsApi.preview(edit, options?)`
  - `SteamCollectionsApi.diff(edit, options?)`
  - `SteamCollectionsApi.edit(options?)`
  - `SteamBackupsApi.list(options?)`
  - `SteamBackupsApi.previewPrune(options?)`
  - `SteamBackupsApi.prune(options?)`
  - `SteamBackupsApi.restore(backupPath, options?)`
  - `SteamBackupsApi.restoreLatest(options?)`
  - `SteamShortcutsApi.list(options?)`
  - `SteamShortcutsApi.raw(options?)`
  - `SteamShortcutsApi.listBackups(options?)`
  - `SteamShortcutsApi.previewBackupPrune(options?)`
  - `SteamShortcutsApi.pruneBackups(options?)`
  - `SteamShortcutsApi.restoreBackup(backupPath, options?)`
  - `SteamShortcutsApi.restoreLatestBackup(options?)`
  - `SteamShortcutsApi.create(input, options?)`
  - `SteamShortcutsApi.update(appId, patch, options?)`
  - `SteamShortcutsApi.delete(appId, options?)`
  - `SteamShortcutsApi.batch(edit, options?)`
  - `SteamShortcutsApi.edit(options?)`
  - `SteamLibraryCacheApi.list(options?)`
  - `SteamLibraryCacheApi.app(appId, options?)`
  - `SteamLibraryCacheApi.achievementProgress(options?)`
  - `SteamMediaApi.screenshots(options?)`
  - `SteamMediaApi.screenshotsForApp(appId, options?)`
  - `SteamMediaApi.recordings(options?)`
  - `SteamMediaApi.recordingsForApp(appId, options?)`

## 0.0.2

### Patch Changes

- Remove roadmap and current scope sections from the README.
