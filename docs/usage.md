# Usage

Steam APIs are exported from `gamelibio/steam`.

## Install

```bash
bun install
```

## High-level client

```ts
import { SteamClient } from "gamelibio/steam";

const steam = new SteamClient({
  rootPath: "/home/deck/.local/share/Steam",
  userId: "123456789",
});

const folders = await steam.libraryFolders();
const apps = await steam.installedApps();
const artwork = await steam.artwork.list();
const screenshots = await steam.media.screenshots();
const recordings = await steam.media.recordings();
const cacheEntries = await steam.libraryCache.list();
const shortcuts = await steam.shortcuts.list();
const collections = await steam.collections.list();

console.log({
  folders: folders.length,
  apps: apps.length,
  artwork: artwork.length,
  screenshots: screenshots.length,
  recordings: recordings.length,
  cacheEntries: cacheEntries.length,
  shortcuts: shortcuts.length,
  collections: collections.length,
});
```

If only one Steam user has collection data, `SteamClient` can resolve it:

```ts
const steam = new SteamClient({ rootPath: "/home/deck/.local/share/Steam" });
const userId = await steam.resolveUserId();
```

If multiple users have collection data, pass `userId` explicitly.

Read account metadata when Steam has it:

```ts
const accounts = await steam.accounts();
const secondUser = steam.forUser("987654321");
```

## Discovery

```ts
import { SteamClient, findSteamRoot, findSteamRoots } from "gamelibio/steam";

const roots = await findSteamRoots();
const rootPath = await findSteamRoot();
const steam = await SteamClient.discover({ userId: "123456789" });
```

If discovery finds no roots or multiple roots, pass `rootPath` explicitly.

## Low-level functions

```ts
import { readCollections, readInstalledApps, readLibraryFolders } from "gamelibio/steam";

const rootPath = "/home/deck/.local/share/Steam";
const userId = "123456789";

const folders = await readLibraryFolders(rootPath);
const apps = await readInstalledApps(rootPath);
const collections = await readCollections(rootPath, userId);
```

## Raw data

Clean objects include `raw` for unsupported fields.

```ts
const [collection] = await steam.collections.list();
const [cacheEntry] = await steam.libraryCache.list();
const [shortcut] = await steam.shortcuts.list();

console.log(collection?.name);
console.log(collection?.raw);
console.log(cacheEntry?.achievements.total);
console.log(cacheEntry?.raw);
console.log(shortcut?.appName);
console.log(shortcut?.raw);
```

For full collection namespace access:

```ts
const namespace = await steam.rawCollections();
const rawShortcuts = await steam.shortcuts.raw();
```

## Shortcut changes

Methods on `steam.shortcuts` write immediately:

```ts
await steam.shortcuts.create({
  appName: "Example launcher",
  exe: '"/home/deck/Games/example/run.sh"',
  startDir: "/home/deck/Games/example",
  tags: ["Imported"],
});

await steam.shortcuts.update(-123456789, { tags: ["Imported", "Backlog"] });
await steam.shortcuts.delete(-123456789);
```

Use `batch` or `edit` when making multiple shortcut changes.

Shortcut backups are available on the same API:

```ts
const backups = await steam.shortcuts.listBackups();
await steam.shortcuts.restoreLatestBackup();
```

## Collection changes

Methods on `steam.collections` write immediately:

```ts
await steam.collections.create({ name: "Co-op", appIds: [111111] });
await steam.collections.addApps("uc-co-op", [222222]);
await steam.collections.rename("uc-co-op", "Local co-op");
await steam.collections.removeApps("uc-co-op", [111111]);
await steam.collections.delete("uc-co-op");
```

Write methods check for a running Steam process by default. Pass `{ guardSteamProcess: false }` only when you handle that safety check yourself.

Use `batch` to load once, make several changes, and write once:

```ts
await steam.collections.batch((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222, 333333]);
  collections.rename("uc-co-op", "Local co-op");
});
```

Preview a batch without writing:

```ts
const preview = await steam.collections.preview((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("favorite", [222222]);
});
```

Diff a batch without writing:

```ts
const diff = await steam.collections.diff((collections) => {
  collections.addApps("favorite", [222222]);
});
```

Export active collections to portable JSON data:

```ts
const data = await steam.collections.export();
```

Import exported collection data:

```ts
await steam.collections.import(data);
await steam.collections.import(data, { mode: "replace" });
```

Use `edit` when you want to hold the in-memory batch yourself and commit explicitly:

```ts
const collections = await steam.collections.edit();

collections.create({ name: "Co-op", appIds: [111111] });
collections.addApps("uc-co-op", [222222]);

await collections.commit();
```

Use `await using` to batch edits and auto-commit when the scope exits:

```ts
async function updateCollections(steam: SteamClient) {
  await using collections = await steam.collections.edit();

  // Changes are kept in memory inside this scope.
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222]);

  // The edit session commits automatically when the function exits.
}
```

## Backups

```ts
const backups = await steam.backups.list();
await steam.backups.restoreLatest();

const staleBackups = await steam.backups.previewPrune({ keepLatest: 10 });
await steam.backups.prune({ keepLatest: 10 });
```
