# Recipes

Steam APIs are exported from `gamelibio/steam`.

Examples use:

```ts
import { SteamClient } from "gamelibio/steam";

const steam = new SteamClient({
  rootPath: "/home/deck/.local/share/Steam",
  userId: "123456789",
});
```

## Find users

```ts
const users = await steam.users();
const userId = await steam.resolveUserId();
```

If multiple users have collection data, pass `userId` to `SteamClient`.

## Read accounts

```ts
const accounts = await steam.accounts();

for (const account of accounts) {
  console.log(account.userId, account.personaName, account.hasCollections);
}
```

## Switch users

```ts
const secondUser = steam.forUser("987654321");
const collections = await secondUser.collections.list();
```

## Discover Steam

```ts
import {
  SteamClient,
  findSteamRoot,
  findSteamRoots,
  getDefaultSteamRootCandidates,
} from "gamelibio/steam";

const candidates = getDefaultSteamRootCandidates();
const roots = await findSteamRoots();
const rootPath = await findSteamRoot();
const steam = await SteamClient.discover({ userId: "123456789" });
```

Use explicit `rootPath` when discovery finds no root or more than one root.

## Discover from custom paths

```ts
const roots = await findSteamRoots({
  candidates: [
    "D:\\SteamLibrary",
    "/mnt/d/SteamLibrary",
    "/home/me/.local/share/Steam",
  ],
});

const steam = new SteamClient({
  rootPath: roots[0],
  userId: "123456789",
});
```

## Read library folders

```ts
const libraryFolders = await steam.libraryFolders();

for (const folder of libraryFolders) {
  console.log(folder.path);
  console.log(folder.steamPath);
  console.log(Object.keys(folder.apps).length);
}
```

## Read installed apps

```ts
const apps = await steam.installedApps();

for (const app of apps) {
  console.log(app.appId, app.name, app.installDir);
}
```

## Read library cache metadata

```ts
const cacheEntries = await steam.libraryCache.list();

for (const entry of cacheEntries) {
  console.log(entry.appId, entry.achievements.achieved, entry.achievements.total);
}
```

Read one app:

```ts
const exampleCache = await steam.libraryCache.app(111111);
```

Read global achievement progress:

```ts
const progress = await steam.libraryCache.achievementProgress();
```

## Read artwork paths

```ts
const artwork = await steam.artwork.app(111111);

console.log(artwork.header);
console.log(artwork.capsule);
console.log(artwork.hero);
console.log(artwork.logo);
```

List all cached artwork:

```ts
const allArtwork = await steam.artwork.list();
```

## Read screenshots

```ts
const screenshots = await steam.media.screenshots();

for (const screenshot of screenshots) {
  console.log(screenshot.appId, screenshot.path, screenshot.thumbnailPath);
}
```

Read screenshots for one app:

```ts
const appScreenshots = await steam.media.screenshotsForApp(111111);
```

## Read recordings

```ts
const recordings = await steam.media.recordings();

for (const recording of recordings) {
  console.log(recording.appId, recording.timelinePath, recording.videoDirectoryPath);
  console.log(recording.chunkPaths.length);
}
```

Read recordings for one app:

```ts
const appRecordings = await steam.media.recordingsForApp(111111);
```

## Read non-Steam shortcuts

```ts
const shortcuts = await steam.shortcuts.list();

for (const shortcut of shortcuts) {
  console.log(shortcut.appName, shortcut.exe, shortcut.tags);
}
```

Use raw data when Steam stores shortcut fields that gamelibio does not model yet:

```ts
const rawShortcuts = await steam.shortcuts.raw();
```

## Write non-Steam shortcuts

```ts
await steam.shortcuts.create({
  appName: "Example launcher",
  exe: '"/home/deck/Games/example/run.sh"',
  startDir: "/home/deck/Games/example",
  tags: ["Imported"],
});
```

Update or delete by app id:

```ts
await steam.shortcuts.update(-123456789, {
  appName: "Example launcher updated",
  tags: ["Imported", "Backlog"],
});

await steam.shortcuts.delete(-123456789);
```

Batch several shortcut changes into one write:

```ts
await steam.shortcuts.batch((shortcuts) => {
  shortcuts.create({
    appName: "Example launcher",
    exe: '"/home/deck/Games/example/run.sh"',
  });
  shortcuts.update(-123456789, { tags: ["Imported"] });
});
```

## Restore a shortcut backup

```ts
const [latestShortcutBackup] = await steam.shortcuts.listBackups();

if (latestShortcutBackup) {
  await steam.shortcuts.restoreBackup(latestShortcutBackup.path);
}
```

Or restore the latest backup directly:

```ts
await steam.shortcuts.restoreLatestBackup();
```

## Read collections

```ts
const collections = await steam.collections.list();

for (const collection of collections) {
  console.log(collection.name, collection.appIds);
}
```

## Read raw collection data

```ts
const namespace = await steam.collections.raw();
const rawNamespace = await steam.rawCollections();
```

Use raw data when Steam stores fields that gamelibio does not model yet.

## Create a collection

```ts
await steam.collections.create({
  name: "Co-op",
  appIds: [111111, 222222],
});
```

## Rename a collection

```ts
await steam.collections.rename("uc-co-op", "Local co-op");
```

Collection refs can be ids like `uc-co-op` or full keys like `user-collections.uc-co-op`.

## Add and remove apps

```ts
await steam.collections.addApps("uc-co-op", [333333]);
await steam.collections.removeApps("uc-co-op", [111111]);
```

## Delete a collection

```ts
await steam.collections.delete("uc-co-op");
```

Deletes are soft deletes, matching Steam's collection data style.

## Batch several changes

```ts
await steam.collections.batch((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222, 333333]);
  collections.rename("uc-co-op", "Local co-op");
});
```

`batch` loads once and writes once.

## Preview changes without writing

```ts
const preview = await steam.collections.preview((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.rename("favorite", "Faves");
  collections.addApps("favorite", [222222]);
});

console.log(preview.created);
console.log(preview.renamed);
console.log(preview.appChanges);
```

## Diff changes without writing

```ts
const diff = await steam.collections.diff((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("favorite", [222222]);
});

console.log(diff.changed);
console.log(diff.before);
console.log(diff.after);
console.log(diff.rawBefore);
console.log(diff.rawAfter);
```

## Export collections

```ts
const data = await steam.collections.export();

console.log(JSON.stringify(data, null, 2));
```

## Import collections

```ts
await steam.collections.import({
  version: 1,
  collections: [
    { name: "Co-op", appIds: [111111, 222222] },
    { name: "Arcade", appIds: [333333] },
  ],
});
```

Import merges by collection name by default.

## Replace collections from export data

```ts
await steam.collections.import(
  {
    version: 1,
    collections: [
      { name: "Co-op", appIds: [111111, 222222] },
      { name: "Arcade", appIds: [333333] },
    ],
  },
  { mode: "replace" },
);
```

`replace` soft-deletes collections that are missing from the import data.

## Edit and commit explicitly

```ts
const collections = await steam.collections.edit();

collections.create({ name: "Co-op", appIds: [111111] });
collections.addApps("uc-co-op", [222222]);

console.log(collections.collections());
console.log(collections.diff());
await collections.commit();
```

## Auto-commit with await using

```ts
async function updateCollections(steam: SteamClient) {
  await using collections = await steam.collections.edit();

  // Changes are kept in memory inside this scope.
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222]);

  // The edit session commits automatically when the function exits.
}
```

The edit session commits when the `await using` binding goes out of scope.

## Disable backups

```ts
await steam.collections.create(
  { name: "Temporary", appIds: [111111] },
  { backup: false },
);
```

Backups are enabled by default.

## Disable the Steam process guard

```ts
await steam.collections.create(
  { name: "Temporary", appIds: [111111] },
  { guardSteamProcess: false },
);
```

The guard is enabled by default for writes.

## List backups

```ts
const backups = await steam.backups.list();

for (const backup of backups) {
  console.log(backup.path, backup.createdAt);
}
```

## Preview backup cleanup

```ts
const staleBackups = await steam.backups.previewPrune({
  keepLatest: 10,
  olderThan: new Date("2026-01-01T00:00:00.000Z"),
});

for (const backup of staleBackups) {
  console.log(backup.path);
}
```

## Clean old backups

```ts
await steam.backups.prune({
  keepLatest: 10,
  olderThan: new Date("2026-01-01T00:00:00.000Z"),
});

await steam.shortcuts.pruneBackups({
  keepLatest: 10,
});
```

## Restore a backup

```ts
const [latest] = await steam.backups.list();

if (latest) {
  await steam.backups.restore(latest.path);
}
```

## Restore the latest backup

```ts
await steam.backups.restoreLatest();
```

## Low-level reads

```ts
import {
  readCollections,
  readArtwork,
  readInstalledApps,
  readLibraryCache,
  readLibraryFolders,
  readRecordings,
  readScreenshots,
  readShortcuts,
} from "gamelibio/steam";

const rootPath = "/home/deck/.local/share/Steam";
const userId = "123456789";

const libraryFolders = await readLibraryFolders(rootPath);
const apps = await readInstalledApps(rootPath);
const artwork = await readArtwork(rootPath);
const screenshots = await readScreenshots(rootPath, userId);
const recordings = await readRecordings(rootPath, userId);
const cacheEntries = await readLibraryCache(rootPath, userId);
const collections = await readCollections(rootPath, userId);
const shortcuts = await readShortcuts(rootPath, userId);
```

## Low-level collection mutation

```ts
import {
  createCollectionInNamespace,
  readRawCollectionsNamespace,
  writeRawCollectionsNamespace,
} from "gamelibio/steam";

const namespace = await readRawCollectionsNamespace(rootPath, userId);
const next = createCollectionInNamespace(namespace, {
  name: "Co-op",
  appIds: [111111],
});

await writeRawCollectionsNamespace(rootPath, userId, next);
```
