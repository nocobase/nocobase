# User sync maintenance

Follow the repository `AGENTS.md` and `packages/app/app-skills/skills/nocobase-app-plugin-development/SKILL.md`; its references own the shared plugin, dependency, API, i18n and testing rules. How to write a source plugin belongs in `skills/nocobase-app-plugin-user-sync/`.

## Module boundaries

- `server/source-types.ts` and `client/source-types.ts` are the public, experimental interface of source plugins. Changing a name or a field there breaks other plugins: change the Skill and `packages/examples/app-plugin-user-sync-example` with it.
- `server/sources/service.ts` owns every rule about a source. Routes only check access and translate to HTTP; pages only save a round trip and are never the check.
- `server/sync/service.ts` owns a sync from its start to its history. `server/plan/` decides what happens to each user, from data alone and without a database, so test matching and naming rules there. `server/sync/account-writer.ts` is the only code that writes accounts.
- `shared/` holds what the routes and the pages exchange. It imports nothing from `server/` or `client/`.
- `client/components/` is copied from the application template. Update it from there instead of changing a copy.

## Invariants

- Never return, log or put into an error message what a source plugin declared as `secret`, nor the message of an unexpected error of a source: it can contain an address or a credential.
- A saved secret goes only to servers it was saved for. Compare the servers before anything is contacted, in a test too.
- Once data was written for a source, its connection mode, authenticator and `identityFields` are fixed: another directory would match its external IDs to the wrong people.
- Deleting a source removes its settings and links only. Accounts, departments and history stay.
- Nothing but the draft of a sync is written before the confirmation, and only the plan version the administrator saw can be confirmed.
- A draft that can no longer be confirmed keeps only its reason: `closeDraft` clears what was read, the review base and the counts, and deletes the items in one transaction. Whatever saves something read checks in the same statement that the draft is still valid.
- A draft goes on only while its source is there and has the connection and identity it was read with. `sourceKey` in its settings, a salted slow hash of them with their secrets (`server/sources/fingerprint.ts`), is compared before anything read is stored, previewed or confirmed. Never store the settings themselves or a plain hash of them. Settings that were changed and changed back do not matter. Names, sync options, linking rules and how accounts are treated do not count; add a setting to `settingsOf` in `server/sources/catalog.ts` when it decides who the people are or where they come from.
- `endChangedDrafts` removes such drafts early, after `auth` or `userSync` changed and when the application starts. It is only a clean-up: it never keeps a change from being saved or the application from starting, and a draft it could not end is refused by the comparison.
- Each user is written in one transaction, which checks the account again against what the plan was based on. A mismatch is recorded as `CHANGED_SINCE_REVIEW` and never written anyway.
- Lock the row of the sync before the rows of its items, everywhere. The other order deadlocks with closing an interrupted sync.
- A sync that writes yields to the event loop between users: a synchronous database driver would block every other request.
- Never disable, delete or recreate an account because of what a source says; report it.
- The department plugin is an optional peer. Reach it through its token only, and keep working without the package.

## Verification

Run this package's lint, typecheck, tests and build, and those of the example. Run the server tests on every database you can reach, one at a time: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-plugin-user-sync test`. Concurrency errors, such as two syncs starting at once, only show on PostgreSQL and MySQL.
