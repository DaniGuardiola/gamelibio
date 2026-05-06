# gamelibio repo notes

- Bun-maintained TypeScript library for local Steam library data.
- Steam public API exports live in `src/steam.ts` and package subpath `gamelibio/steam`.
- Keep the API layered: high-level `SteamClient` plus lower-level functions.
- Preserve raw Steam data on typed models when practical.
- Steam writes should keep backup-by-default and atomic replacement behavior.
- Do not write to the real Steam install unless the task explicitly needs it.
- Use fixtures and `/tmp` for tests that touch files.
- Use synthetic ids, account names, app names, and paths in docs/tests/fixtures. Do not copy real local Steam data into repo files.
- Update README/docs when user-facing behavior, API shape, or workflows change.
- Run `bun test`, `bun run typecheck`, `bun run build`, `bun run lint`, and `bun run fmt:check` before finishing code changes.
- Regenerate API docs with `bun run docs:api` when exported API changes.
- Run `bun run fmt` after regenerating API docs.
