# gamelibio

Async TypeScript APIs for local Steam library data.

Steam APIs are exported from `gamelibio/steam`.

## Docs

- [Docs index](docs/index.md)
- [Usage guide](docs/usage.md)
- [Recipes](docs/recipes.md)
- [API reference](docs/api/README.md)
- [Steam data notes](docs/steam-data.md)
- [Write safety](docs/writes.md)
- [Roadmap](docs/roadmap.md)

```bash
bun install
```

## Scripts

```bash
bun test
bun run typecheck
bun run build
```

## Usage

```ts
import { SteamClient, readCollections } from "gamelibio/steam";

const rootPath = "/home/deck/.local/share/Steam";
const userId = "123456789";

const steam = new SteamClient({ rootPath, userId });

// Or discover a Steam root automatically:
const discoveredSteam = await SteamClient.discover({ userId });

const [folders, apps, collections] = await Promise.all([
  steam.libraryFolders(),
  steam.installedApps(),
  steam.collections.list(),
]);

const shortcuts = await steam.shortcuts.list();
const cacheEntries = await steam.libraryCache.list();
const artwork = await steam.artwork.list();
const screenshots = await steam.media.screenshots();
const recordings = await steam.media.recordings();

const sameCollections = await readCollections(rootPath, userId);
console.log({
  folders: folders.length,
  apps: apps.length,
  collections: collections.length,
  shortcuts: shortcuts.length,
  cacheEntries: cacheEntries.length,
  artwork: artwork.length,
  screenshots: screenshots.length,
  recordings: recordings.length,
  sameCollections: sameCollections.length,
});
```

Collection changes write immediately:

```ts
await steam.collections.create({ name: "Co-op", appIds: [111111] });
await steam.collections.addApps("uc-co-op", [222222]);
```

Use `batch` to make several changes with one write:

```ts
await steam.collections.batch((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222]);
  collections.rename("uc-co-op", "Local co-op");
});
```

Preview changes without writing:

```ts
const preview = await steam.collections.preview((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
});

const diff = await steam.collections.diff((collections) => {
  collections.addApps("from-tag-Favorites", [222222]);
});
```

## Current scope

- Read Steam library folders from `steamapps/libraryfolders.vdf`.
- Read installed app manifests from `steamapps/appmanifest_*.acf`.
- Read cached artwork paths from `appcache/librarycache/<appId>/`.
- Read screenshots from `userdata/<userId>/760/remote/<appId>/screenshots/`.
- Read recordings from `userdata/<userId>/gamerecordings/`.
- Read per-user library cache metadata from `userdata/<userId>/config/librarycache/*.json`.
- Read non-Steam shortcuts from `userdata/<userId>/config/shortcuts.vdf`.
- Read modern Steam collections from `userdata/<userId>/config/cloudstorage/cloud-storage-namespace-1.json`.
- Write collection and non-Steam shortcut data with Steam process guards, timestamped backups, and atomic file replacement.
- Expose clean typed objects with `raw` data preserved for advanced callers.

Steam should be closed before writes so it does not overwrite or race file changes.

## Roadmap

- [x] TypeScript library project setup.
- [x] VDF parser/stringifier for Steam config files.
- [x] Read library folders from `libraryfolders.vdf`.
- [x] Read installed app manifests from `appmanifest_*.acf`.
- [x] Read modern Steam collections.
- [x] Write collection namespace data with backups and atomic replacement.
- [x] High-level `SteamClient` plus lower-level pure-ish functions.
- [x] Typed clean models with raw data escape hatches.
- [x] Collection mutation helpers: create, rename, soft-delete, add apps, remove apps.
- [x] Batched collection edits with one write.
- [x] Steam root autodiscovery for common Windows, Linux, macOS, and WSL installs.
- [x] Multi-user helpers and account metadata.
- [x] Backup listing and restore helpers.
- [x] Shortcut backup listing and restore helpers.
- [x] Collection edit previews without writing.
- [x] Dry-run collection write diffs.
- [x] Steam process detection before writes.
- [x] Read non-Steam shortcuts.
- [x] Write non-Steam shortcuts.
- [x] Read library cache metadata.
- [x] Read artwork/grid asset paths.
- [x] Read screenshots.
- [x] Read recordings.
- [x] Stale backup cleanup.
- [x] Import/export helpers for collections.
- [ ] Cloud/local config helpers beyond collections.
- [ ] Import/export helpers for more formats.
- [ ] Broader real-world fixture coverage across Steam client versions.
