# Steam data notes

## Library folders

Read from:

```text
<steam-root>/steamapps/libraryfolders.vdf
```

The API returns typed folders:

- `path`: usable local path, normalized for WSL when possible.
- `steamPath`: original Steam path from the VDF.
- `apps`: app id to size map from Steam.
- `raw`: original parsed VDF object.

## Installed apps

Read from:

```text
<library-path>/steamapps/appmanifest_<appid>.acf
```

The API returns app id, name, install dir, size, timestamps, manifest path, library path, and raw manifest data.

## Artwork

Read from:

```text
<steam-root>/appcache/librarycache/<app-id>/
```

The API returns local paths for cached header, capsule, hero, hero blur, logo, and custom image files.

## Screenshots

Read from:

```text
<steam-root>/userdata/<user-id>/760/remote/<app-id>/screenshots/
<steam-root>/userdata/<user-id>/760/remote/<app-id>/screenshots/thumbnails/
```

The API returns screenshot paths, thumbnail paths when present, app ids, file names, and timestamps parsed from Steam's screenshot file names.

## Recordings

Read from:

```text
<steam-root>/userdata/<user-id>/gamerecordings/timelines/
<steam-root>/userdata/<user-id>/gamerecordings/video/
```

The API returns timeline paths, matching video directories when found, chunk paths, app ids, recording timestamps, and raw timeline JSON.

## Library cache metadata

Read from:

```text
<steam-root>/userdata/<user-id>/config/librarycache/<appid>.json
<steam-root>/userdata/<user-id>/config/librarycache/achievement_progress.json
```

The API returns per-app achievement cache data, global achievement progress rows, and raw cache entries.

## Non-Steam shortcuts

Read from:

```text
<steam-root>/userdata/<user-id>/config/shortcuts.vdf
```

The API returns app id, app name, executable, start directory, launch options, tags, Steam overlay/config flags, last played time, and raw shortcut data.

Shortcut writes use the same file, with backups and Steam process guards enabled by default.

## Collections

Modern Steam collections are read from:

```text
<steam-root>/userdata/<user-id>/config/cloudstorage/cloud-storage-namespace-1.json
```

Collection entries use keys like:

```text
user-collections.<id>
```

The API exposes:

- `id`
- `name`
- `appIds`
- `removedAppIds`
- `isDeleted`
- `key`
- `timestamp`
- `version`
- `raw`

## Accounts

Account metadata is read from:

```text
<steam-root>/config/loginusers.vdf
```

The local `userdata` id is derived from SteamID64 when login metadata is available.

## Current assumptions

- Steam is closed while writing.
- `rootPath` can be explicit or discovered from common install locations.
- Collection storage uses the modern cloudstorage JSON file.
- Library cache storage uses per-user JSON files.
- VDF values are represented as strings, matching Steam files.
- `shortcuts.vdf` is binary VDF.
