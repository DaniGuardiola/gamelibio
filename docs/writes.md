# Write safety

Steam should be closed before writes. If Steam is open, it may overwrite local changes or race writes.

By default, write methods check for a running Steam process and throw `SteamRunningError` before touching files.

```ts
import { isSteamRunning } from "gamelibio/steam";

if (await isSteamRunning()) {
  throw new Error("Close Steam first");
}
```

Disable the guard only when another safety layer is responsible for process state:

```ts
await steam.collections.create(
  { name: "Co-op", appIds: [111111] },
  {
    guardSteamProcess: false,
  },
);
```

The same guard applies to non-Steam shortcut writes.

## Backups

Collection and shortcut writes create timestamped backups by default:

```text
cloud-storage-namespace-1.json.2026-05-06T09-00-00-508Z.bak
shortcuts.vdf.2026-05-06T09-00-00-508Z.bak
```

Disable backups only when you already have your own safety layer:

```ts
await steam.writeRawCollections(namespace, { backup: false });
```

## Atomic replacement

Writes go to a temporary file first, then replace the target file with `rename`.

## Restore

Restore the newest backup while Steam is closed:

```ts
await steam.backups.restoreLatest();
```

Or restore a specific backup:

```ts
const [latest] = await steam.backups.list();

if (latest) {
  await steam.backups.restore(latest.path);
}
```

Shortcut backups are scoped through `steam.shortcuts`:

```ts
const [latestShortcutBackup] = await steam.shortcuts.listBackups();

if (latestShortcutBackup) {
  await steam.shortcuts.restoreBackup(latestShortcutBackup.path);
}
```

Manual restore is also possible by copying a backup over the active file:

```bash
cp cloud-storage-namespace-1.json.<timestamp>.bak cloud-storage-namespace-1.json
```

## Tested write path

The write path has been tested against a real local Steam install by:

- writing an unchanged raw namespace and comparing hashes before/after.
- creating a temporary collection with two apps.
- opening Steam to verify the collection appeared.
- restoring the backup and verifying the collection disappeared from the file.

## Batching patterns

Most `steam.collections` methods write immediately:

```ts
await steam.collections.create({ name: "Co-op", appIds: [111111] });
```

Use `batch` when making multiple collection changes. This creates one backup and writes once:

```ts
await steam.collections.batch((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222]);
});
```

Use `edit` for an explicit in-memory batch:

```ts
const collections = await steam.collections.edit();

collections.create({ name: "Co-op", appIds: [111111] });
collections.addApps("uc-co-op", [222222]);

await collections.commit();
```

Use `await using` to auto-commit the edit session when the scope exits:

```ts
async function updateCollections(steam: SteamClient) {
  await using collections = await steam.collections.edit();

  // Changes are kept in memory inside this scope.
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("uc-co-op", [222222]);

  // The edit session commits automatically when the function exits.
}
```

## Preview changes

Use `preview` to inspect a batch without writing:

```ts
const preview = await steam.collections.preview((collections) => {
  collections.create({ name: "Co-op", appIds: [111111] });
  collections.addApps("favorite", [222222]);
});

console.log(preview.created);
console.log(preview.appChanges);
```

Use `diff` for before/after collections and raw namespace data:

```ts
const diff = await steam.collections.diff((collections) => {
  collections.addApps("favorite", [222222]);
});

console.log(diff.before);
console.log(diff.after);
console.log(diff.rawBefore);
console.log(diff.rawAfter);
```
