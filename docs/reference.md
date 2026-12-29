# Reference

Everything can be imported from `gamelibio`. `gamelibio/steam` has the same exports.

There are two layers:

- [`SteamClient`](#steamclient) knows the Steam folder and the user, so you don't have to pass them.
- [Functions](#functions) work on one file, or on data in memory, and take everything as arguments.

Your editor shows the exact types, and "go to definition" opens the TypeScript source.

## SteamClient

### Create one

```ts
const steam = await SteamClient.discover({ userId: "123456789" });
const same = new SteamClient({ rootPath: "/home/deck/.local/share/Steam" });
```

| Option          | Default                 |                                                                                                                                                               |
| --------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rootPath`      |                         | The Steam folder. Only for `new SteamClient()`, where it's required.                                                                                          |
| `candidates`    | The usual places        | Folders where Steam could be. Only for `discover()`.                                                                                                          |
| `userId`        | The only user           | The number that names a folder in `userdata`. With several users, the default is the only one with collections, and otherwise methods that need a user throw. |
| `backupOnWrite` | `true`                  | Default for the `backup` option of writes.                                                                                                                    |
| `onSkipped`     | Emits a process warning | Called with a `SteamDataParseError` for each entry that can't be read. `error.cause` is the reason.                                                           |

### Methods

| Method                                     |                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| `libraryFolders()`                         | Library folders, with their apps and sizes.                                       |
| `installedApps()`                          | Installed apps in all library folders. Skips damaged manifests.                   |
| `users()`                                  | Ids of the users in `userdata`.                                                   |
| `accounts()`                               | Users with their SteamID64 and names, the most recent one first.                  |
| `resolveUserId()`                          | The user that other methods use by default.                                       |
| `forUser(userId)`                          | A client for another user, with the same options.                                 |
| `readCollections()`, `rawCollections()`    | Same as `collections.list()` and `collections.raw()`.                             |
| `writeCollections(collections, options?)`  | Saves changed collection objects, with their filters. It doesn't create new ones. |
| `writeRawCollections(namespace, options?)` | Replaces the whole collections file.                                              |

Every method that needs a user also accepts `{ userId }` in its last argument.

Sizes are BigInts, which `JSON.stringify()` doesn't support. Convert them first, for example with `Number()`.

### Write options

| Option              | Default         |                                                  |
| ------------------- | --------------- | ------------------------------------------------ |
| `backup`            | `backupOnWrite` | Copy the file before changing it.                |
| `guardSteamProcess` | `true`          | Throw a `SteamRunningError` if Steam is running. |

Writes return `{ path, backupPath }`. There is no `backupPath` if there was no file before, or if `backup` is `false`.

### steam.collections

| Method                                     |                                                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `list()`                                   | Collections sorted by name, including the deleted ones.                                     |
| `raw()`                                    | The parsed file.                                                                            |
| `create({ name, appIds?, id? }, options?)` | Makes an unused id from the name, or throws if there is a collection with the one you pass. |
| `rename(id, name, options?)`               |                                                                                             |
| `delete(id, options?)`                     | Marks it as deleted.                                                                        |
| `addApps(id, appIds, options?)`            |                                                                                             |
| `removeApps(id, appIds, options?)`         |                                                                                             |
| `batch(edit, options?)`                    | Runs `edit` with an [editor](#editors), and writes once.                                    |
| `preview(edit)`                            | What `batch` would create, delete, rename, add and remove.                                  |
| `diff(edit)`                               | Same, plus all collections and raw data before and after.                                   |
| `edit(options?)`                           | An [editor](#editors) to use on your own.                                                   |
| `export()`                                 | Portable data, without the deleted collections.                                             |
| `import(data, options?)`                   | Creates or replaces collections, matching them by name.                                     |

App ids can be signed, like the ones of shortcuts. They are saved unsigned, as Steam does. Renaming a deleted collection, or changing its apps, throws.

`import` also has these options:

- `mode`: `"merge"` (default) leaves other collections alone. `"replace"` deletes them.
- `preserveIds`: also match by id, and create collections with the id they had. Off by default.

```ts
const data = await steam.collections.export();
await writeFile("collections.json", JSON.stringify(data));

await steam.collections.import(data, { mode: "replace" });
```

Imported collections with the same name become one. If two of them have different filters, `import` throws and writes nothing. A collection without filters keeps the ones it had with `"merge"`, and loses them with `"replace"`.

An export has the apps of each collection, and the filters of dynamic ones. For those, it doesn't have the apps that match the filters, or the ones you removed by hand. Importing keeps those with `"merge"`, except for the ones in the export, and clears them with `"replace"`.

### steam.backups

Backups of collections. `steam.shortcuts` has its own.

| Method                    |                                                                         |
| ------------------------- | ----------------------------------------------------------------------- |
| `list()`                  | Backups made by gamelibio, newest first. Your own copies aren't listed. |
| `restore(path, options?)` | Restores any file, also your own copies. Accepts write options.         |
| `restoreLatest(options?)` |                                                                         |
| `previewPrune(options?)`  | What `prune` would delete.                                              |
| `prune(options?)`         | Deletes backups, and returns them. Without options, it deletes nothing. |

Restoring throws, and writes nothing, if the file isn't a backup, or if all the collections or shortcuts in it are damaged. If only some entries are damaged, they are restored too. Each one is reported to `onSkipped` before writing, so you can throw there to stop.

`prune` takes `keepLatest`, a number, and `olderThan`, a `Date`. It throws a `RangeError` if one isn't valid. With both, it always keeps the latest ones, and deletes the others if they are older than the date.

### steam.shortcuts

| Method                                    |                                                                 |
| ----------------------------------------- | --------------------------------------------------------------- |
| `list()`                                  | Shortcuts to non-Steam games. Skips the ones it can't read.     |
| `raw()`                                   | The parsed file.                                                |
| `create({ appName, exe, ... }, options?)` | The app id comes from `exe` and `appName`, unless you pass one. |
| `update(appId, changes, options?)`        | The app id never changes, even if the name does.                |
| `delete(appId, options?)`                 |                                                                 |
| `batch(edit, options?)`, `edit(options?)` | Like in collections.                                            |
| `listBackups()`                           |                                                                 |
| `restoreBackup(path, options?)`           |                                                                 |
| `restoreLatestBackup(options?)`           |                                                                 |
| `previewBackupPrune()`, `pruneBackups()`  | Same options as in `steam.backups`.                             |

Put `exe` in double quotes if the path has spaces: `'"/home/deck/My Games/run.sh"'`.

In `update()`, passing `undefined` clears a field, or gives it back its default value. Leave out the ones you don't want to change.

Shortcuts that can't be read stay in the file when you write. If several shortcuts have the same id, `update()` and `delete()` throw. All writes throw if the file has text that isn't valid UTF-8, or repeated entries, because they would be lost.

### Editors

`edit()` returns a `SteamCollectionEditor` or a `SteamShortcutEditor`. They have the same methods to make changes, which work in memory and can be chained.

```ts
const shortcuts = await steam.shortcuts.edit();
shortcuts
  .update(-123456789, { hidden: true })
  .create({ appName: "My game", exe: "run.sh" });

console.log(shortcuts.shortcuts());
await shortcuts.commit();
```

- `commit(options?)` writes the changes made since the last commit. Without changes, it writes nothing. Wait for it before using the editor again: until then, changes and commits throw.
- If the file changed in the meantime, your changes are applied to the new contents. If one of them isn't possible anymore, it throws and writes nothing.
- `shortcuts()`, `collections()` and `rawCollections()` return the current state. The only way to change it is with the methods above: `shortcuts()` and `rawCollections()` are frozen, dates included, and `collections()` is a copy. For data that you can change, use `steam.shortcuts.list()` or `steam.collections.raw()`.
- The collection editor also has `preview()` and `diff()`.

### steam.media

| Method                     |                                                               |
| -------------------------- | ------------------------------------------------------------- |
| `screenshots()`            | JPG and PNG screenshots of all apps, newest first.            |
| `screenshotsForApp(appId)` |                                                               |
| `recordings()`             | Recordings of all apps with their video chunks, newest first. |
| `recordingsForApp(appId)`  |                                                               |

### steam.artwork

`list()` and `app(appId)` return paths of the images that Steam downloaded: `header`, `libraryHeader`, `capsule`, `hero`, `heroBlur` and `logo`. Files with other names are in `customImages`.

### steam.libraryCache

| Method                  |                                                              |
| ----------------------- | ------------------------------------------------------------ |
| `list()`                | Achievements of every app in the cache. Skips damaged files. |
| `app(appId)`            | Same for one app, or `undefined`.                            |
| `achievementProgress()` | How many achievements are unlocked in each app.              |

## Errors

All of them extend `SteamDataError`, which is also thrown for writes through a link and for editors used while they are being saved.

- `SteamRunningError`: Steam is open, so nothing was written.
- `SteamDataNotFoundError`: no Steam folder or user, or several to choose from. Also a `userId` that isn't a number, or is `0`.
- `SteamDataParseError`: a file has unexpected contents, or an edit isn't possible (such as renaming a collection that doesn't exist).

## Functions

`rootPath` and `userId` are the first arguments of every function that reads or writes files, unless noted. Functions don't choose a user for you: get one with `resolveSteamUserId(rootPath)`.

**Find Steam**

- `findSteamRoot(options?)` returns the only Steam folder, or throws. `findSteamRoots(options?)` returns all of them, and `getDefaultSteamRootCandidates(home?)` the places where they look.
- `listSteamUserIds(rootPath)`, `resolveSteamUserId(rootPath, userId?)` and `readSteamAccounts(rootPath)`.
- `steamId64ToUserId(id)` and `userIdToSteamId64(id)`.
- `isSteamRunning()` and `assertSteamClosed()`, which throws a `SteamRunningError`.

**Read files**

- `readLibraryFolders(rootPath)`, `readInstalledApps(rootPath, options?)` and `readAppManifest(path, libraryPath?)`.
- `readCollections` and `readRawCollectionsNamespace`.
- `readShortcuts` and `readRawShortcuts`.
- `readScreenshots`, `readScreenshotsForApp`, `readRecordings` and `readRecordingsForApp`.
- `readLibraryCache`, `readLibraryCacheApp` and `readAchievementProgress`.
- `readArtwork(rootPath)` and `readArtworkForApp(rootPath, appId)`.

`readInstalledApps`, `readShortcuts`, `readLibraryCache` and the functions that restore backups accept `{ onSkipped }`.

**Write files**

- `writeCollections`, `writeRawCollectionsNamespace` and `writeShortcuts`. They take the data, and then the write options.

`writeCollections` keeps the filters of a dynamic collection if its object has no `filterSpec` property. To remove them, set it to `undefined`. It writes the objects as they are, so it undoes changes made to those collections after you read them.

**Edit collections in memory**

These take a namespace, which is what `readRawCollectionsNamespace` returns, and return a new one:

- `createCollectionInNamespace`, `renameCollectionInNamespace` and `deleteCollectionInNamespace`.
- `addAppsToCollectionInNamespace` and `removeAppsFromCollectionInNamespace`.
- `importCollectionsIntoNamespace`, `exportCollections(collections)` and `applyCollections(namespace, collections)`.
- `diffCollectionChanges(before, after)` compares two namespaces.

```ts
const namespace = await readRawCollectionsNamespace(rootPath, userId);
const next = createCollectionInNamespace(namespace, { name: "Co-op" });
await writeRawCollectionsNamespace(rootPath, userId, next);
```

**Edit shortcuts in memory**

`createShortcut`, `updateShortcut` and `deleteShortcut` take a list of shortcuts and return a new one. `createShortcutAppId(exe, appName)` returns the default app id.

**Backups**

- `listCollectionBackups`, `restoreCollectionBackup`, `restoreLatestCollectionBackup`, `previewCollectionBackupPrune` and `pruneCollectionBackups`.
- `listShortcutBackups`, `restoreShortcutBackup`, `restoreLatestShortcutBackup`, `previewShortcutBackupPrune` and `pruneShortcutBackups`.
- `selectBackupsToPrune(backups, options)` and `pruneBackups(backups)`, which deletes all the backups you pass.

**Parse**

- `parseVdf`, `stringifyVdf` and `asVdfObject` for text VDF. `parseBinaryVdf` and `stringifyBinaryVdf` for binary.
- `parseLibraryFolders` and `parseLoginUsers`, from parsed VDF.
- `parseRawCollectionsNamespace`, from text, and `parseCollections`, from a namespace.
- `parseShortcuts`, from parsed VDF, `parseShortcutsBuffer`, from a file, and `stringifyShortcuts`.
- `parseLibraryCacheApp`, `parseAchievementProgress` and `parseArtworkPaths`.
- `parseSteamScreenshotDate`, `parseSteamRecordingTimelineName` and `parseSteamRecordingVideoName`, from file names.

**Paths**

`getLibraryFoldersPath`, `getLoginUsersPath`, `getUserDataPath`, `getCollectionsPath`, `getShortcutsPath`, `getLibraryCachePath`, `getLibraryCacheAppPath`, `getAchievementProgressPath`, `getArtworkCachePath`, `getArtworkCacheAppPath`, `getRemoteMediaPath`, `getScreenshotsPath`, `getScreenshotThumbnailsPath`, `getGameRecordingsPath`, `getGameRecordingTimelinesPath` and `getGameRecordingVideosPath`.

## API classes

`steam.collections` and the others are instances of `SteamCollectionsApi`, `SteamShortcutsApi`, `SteamBackupsApi`, `SteamMediaApi`, `SteamArtworkApi` and `SteamLibraryCacheApi`. They are exported mostly for their types.
