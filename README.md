# gamelibio

Read and edit your local Steam library from TypeScript: installed games, collections, non-Steam shortcuts, screenshots and more.

```ts
import { SteamClient } from "gamelibio";

const steam = await SteamClient.discover();

for (const app of await steam.installedApps()) {
  console.log(app.name, app.libraryPath);
}
```

It works on the files of the Steam installation on your machine, so it needs no API key and no network. It has no dependencies.

## Install

```sh
npm install gamelibio
```

It needs Node.js 22.12 or later, or Bun, and is ESM only.

## Read

```ts
await steam.libraryFolders(); // where games are installed
await steam.installedApps(); // name, folder, size as a BigInt, last played...
await steam.collections.list(); // name and app ids
await steam.shortcuts.list(); // non-Steam games
await steam.media.screenshots(); // files, thumbnails and dates
await steam.media.recordings(); // timelines and video chunks
await steam.artwork.list(); // cached headers, capsules, heroes and logos
await steam.libraryCache.list(); // achievements
await steam.accounts(); // users that logged in on this machine
```

`discover()` looks in the usual places on Linux (also Flatpak and Snap), macOS, Windows and WSL. If it finds no installation, or more than one, it throws. In that case, pass the path:

```ts
const steam = new SteamClient({ rootPath: "/home/deck/.local/share/Steam" });
```

If several people use Steam on the machine, choose one with `userId`, which is the name of their folder in `userdata`. `steam.users()` lists them.

```ts
const steam = await SteamClient.discover({ userId: "123456789" });
```

Most objects have a `raw` property with everything Steam stores, including what gamelibio doesn't know about.

## Edit

**Close Steam first.** It keeps its own copy of this data and can overwrite your changes. If Steam is running, writes throw a `SteamRunningError` and change nothing.

```ts
await steam.collections.create({ id: "uc-co-op", name: "Co-op" });
await steam.collections.addApps("uc-co-op", [111111, 222222]);

await steam.shortcuts.create({
  appName: "My game",
  exe: '"/home/deck/Games/my-game/run.sh"',
  tags: ["Homebrew"],
});
```

Without an `id`, a new collection gets one from its name: "Short games" becomes `uc-short-games`, or `uc-short-games-2` if that id is taken. Deleted collections keep theirs, unless you create one with the same `id`.

To make several changes in one write, use `batch`. To see what would change without writing anything, pass the same function to `preview`:

```ts
import type { BatchEdit } from "gamelibio";

const edit: BatchEdit = (collections) => {
  collections.create({ name: "Short games", appIds: [111111] });
  collections.addApps("uc-co-op", [333333]);
  collections.rename("from-tag-Favorites", "The best");
};

const { created, renamed } = await steam.collections.preview(edit);
await steam.collections.batch(edit);
```

Or stage changes yourself with `edit()`. Nothing is written until you call `commit()`:

```ts
const collections = await steam.collections.edit();
collections.create({ name: "To finish", appIds: [222222] });
await collections.commit();
```

## Backups

Every write first copies the file it changes, and leaves the copy next to it. To go back:

```ts
await steam.backups.restoreLatest(); // collections
await steam.shortcuts.restoreLatestBackup();
```

Restoring makes a backup too, so doing it twice brings you back to where you were. Backups are never deleted unless you ask:

```ts
await steam.backups.prune({ keepLatest: 10 });
await steam.shortcuts.pruneBackups({ keepLatest: 10 });
```

## Good to know

- This is an early version. Its tests run on Linux, macOS and Windows with made-up Steam folders, not with a real installation or on WSL. Keep the backups until you've seen your changes in Steam.
- Files are replaced in one step, so a crash doesn't leave them half written. If a file can't be read, or has text that would be lost, writes throw and change nothing. Writes from the same process wait for each other. Writes from different processes don't.
- The check for a running Steam looks at the process list. If it can't read it, it assumes that Steam is closed. To skip the check, pass `{ guardSteamProcess: false }` to a write.
- Writes throw if the file, or one of the user's folders in `userdata`, is a link. It could lead to the files of another user.
- Damaged app manifests, shortcuts and achievement files are skipped, with a process warning for each one. To handle them yourself, pass `onSkipped` to `SteamClient`. A damaged collection isn't skipped: `collections.list()` throws.
- It's not known if Steam Cloud keeps every edit to a collection that already existed, or if Steam reads a collections file that gamelibio made from scratch, for a user who never had one.
- Screenshot dates come from the file names and are read as UTC, so they can be off by some hours.

## Reference

- [Reference](https://github.com/DaniGuardiola/gamelibio/blob/main/docs/reference.md): every method, option and lower-level function.
- [Steam data](https://github.com/DaniGuardiola/gamelibio/blob/main/docs/steam-data.md): which files each part reads and writes.
- [Changelog](https://github.com/DaniGuardiola/gamelibio/blob/main/CHANGELOG.md)

They are also in `node_modules/gamelibio`, with the TypeScript source.

## License

MIT
