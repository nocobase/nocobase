# User sync maintenance

Follow the repository `AGENTS.md` and `packages/app/app-skills/skills/nocobase-app-plugin-development/SKILL.md`; its references own the shared plugin, dependency, API, i18n and testing rules. How to write a source plugin belongs in `skills/nocobase-app-plugin-user-sync/`.

## Module boundaries

- `server/source-types.ts` and `client/source-types.ts` are the public, experimental interface of source plugins. Changing a name or a field there breaks other plugins: change the Skill and `packages/examples/app-plugin-user-sync-example` with it.
- `server/sources/service.ts` owns every rule about a source. Routes only check access and translate to HTTP; pages only save a round trip and are never the check.
- `shared/` holds what the routes and the pages exchange. It imports nothing from `server/` or `client/`.
- `client/components/` is copied from the application template. Update it from there instead of changing a copy.

## Invariants

- Never return, log or put into an error message what a source plugin declared as `secret`, nor the message of an unexpected error of a source: it can contain an address or a credential.
- A saved secret goes only to servers it was saved for. Compare the servers before anything is contacted, in a test too.
- Once data was written for a source, its connection mode, authenticator and `identityFields` are fixed: another directory would match its external IDs to the wrong people.
- Deleting a source removes its settings and links only. Accounts, departments and history stay.
- The department plugin is an optional peer. Reach it through its token only, and keep working without the package.

## Verification

Run this package's lint, typecheck, tests and build, and those of the example. Run the migration test on every server you can reach: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-plugin-user-sync test`.
