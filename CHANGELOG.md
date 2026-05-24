# gamelibio

## 0.0.3

### Patch Changes

- fb4598f: Changed high-level APIs that accept optional user selection to take one options object with `userId` inside it. This is a breaking TypeScript signature change for calls that passed `userId` as a separate positional argument.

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

- 94f897e: Remove roadmap and current scope sections from the README.
