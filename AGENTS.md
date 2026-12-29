# gamelibio repo notes

- Bun-maintained TypeScript library for local Steam library data.
- Steam public API exports live in `src/steam.ts`, available from `gamelibio` and `gamelibio/steam`.
- Keep the API layered: high-level `SteamClient` plus lower-level functions.
- Preserve raw Steam data on typed models when practical.
- Steam writes should keep backup-by-default and atomic replacement behavior.
- Do not write to the real Steam install unless the task explicitly needs it.
- Use fixtures and temporary directories for tests that touch files.
- Use synthetic ids, account names, app names, and paths in docs/tests/fixtures. Do not copy real local Steam data into repo files.
- Update `README.md` and `docs/` when user-facing behavior, API shape, or workflows change. There are no generated API docs: `docs/reference.md` lists every export.
- Source goes in `src` (all of it is published), tests in `test`.
- Run `bun check`, `bun lint`, `bun fmt`, `bun test`, and `bun run check:package` before finishing code changes.
- Add a changeset with `bun changeset` for anything users can notice. Breaking changes are minor versions while the package is on 0.x.
