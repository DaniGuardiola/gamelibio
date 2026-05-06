# Gamelibio docs

gamelibio reads and writes local Steam library data from TypeScript.

Steam APIs are exported from `gamelibio/steam`.

Start here:

- [Usage](usage.md): client API and lower-level functions.
- [Recipes](recipes.md): common tasks by example.
- [API reference](api/README.md): complete generated reference.
- [Steam data notes](steam-data.md): files currently supported.
- [Write safety](writes.md): how writes, backups, and restores work.
- [Roadmap](roadmap.md): current coverage and next targets.

## API layers

The library has two layers:

- `SteamClient`: convenient all-in-one API bound to a Steam root and optional user id.
- Low-level functions: direct file helpers like `readCollections(rootPath, userId)` and `readLibraryFolders(rootPath)`.
