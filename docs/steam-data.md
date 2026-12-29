# Steam data

What each part of gamelibio reads and writes. `<root>` is the Steam folder and `<user>` is a folder in `userdata`, which is what `userId` means everywhere.

| API                                                | Files                                                               | Writes |
| -------------------------------------------------- | ------------------------------------------------------------------- | ------ |
| `steam.libraryFolders()`                           | `<root>/steamapps/libraryfolders.vdf`                               |        |
| `steam.installedApps()`                            | `<library>/steamapps/appmanifest_<app>.acf`                         |        |
| `steam.accounts()`                                 | `<root>/config/loginusers.vdf` and the folders in `<root>/userdata` |        |
| `steam.collections`                                | `<user>/config/cloudstorage/cloud-storage-namespace-1.json`         | yes    |
| `steam.shortcuts`                                  | `<user>/config/shortcuts.vdf`                                       | yes    |
| `steam.libraryCache.list()`, `app()`               | `<user>/config/librarycache/<app>.json`                             |        |
| `steam.libraryCache.achievementProgress()`         | `<user>/config/librarycache/achievement_progress.json`              |        |
| `steam.media.screenshots()`, `screenshotsForApp()` | `<user>/760/remote/<app>/screenshots` and its `thumbnails`          |        |
| `steam.media.recordings()`, `recordingsForApp()`   | `<user>/gamerecordings/timelines` and `<user>/gamerecordings/video` |        |
| `steam.artwork`                                    | `<root>/appcache/librarycache/<app>`                                |        |

Backups are next to the file they copy, with the time in the name: `shortcuts.vdf.2026-05-06T09-00-00-508Z.bak`. Only the users that could read the file can read them. Files with other names are never listed or deleted.

## Library folders

`path` is the folder to use, and `steamPath` is what Steam wrote. They only differ on WSL, where `D:\SteamLibrary` becomes `/mnt/d/SteamLibrary` if Steam's own folder is on the same drive.

## Collections

The file is a JSON array of `[key, entry]` pairs. Collections have keys like `user-collections.<id>`, and other keys are left alone.

- Deleting a collection only marks it as deleted, like Steam does. `list()` returns those too, with `isDeleted: true`.
- Steam has two lists for each collection: added apps (`appIds`) and removed apps (`removedAppIds`).
- Dynamic collections have a `filterSpec`. Steam applies those filters, so the apps that match aren't in `appIds`.

## Shortcuts

`shortcuts.vdf` is binary. gamelibio reads the field types Steam uses in this file (objects, strings and 32-bit integers) and throws if it finds another one.

App ids of shortcuts are signed 32-bit integers in the file, usually negative. Other places, like artwork file names, use the same id unsigned: `appId >>> 0`. Methods accept both, and collections use the unsigned one.

## Text VDF

`parseVdf` returns every value as a string. It doesn't support conditions such as `[$WIN32]`, and throws if it finds one.
