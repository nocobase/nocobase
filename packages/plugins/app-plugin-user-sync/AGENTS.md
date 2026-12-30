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
- A draft ends for good when a change of the authenticator, the external ID or anything else of the connection of its source takes effect, and stays over when the old settings are back. `server/sources/drafts.ts` takes part in every change through `config.beforeChange`: on the page, in Authentication, of other instances, in a reloaded configuration file, and in the process of a `config` command, which registers providers but never boots them. No source or authenticator type is known there. The draft therefore keeps the paths of the authenticator settings its source type read (`server/sources/reads.ts`), and only those are compared; when they could not be noted, every setting but `label` and `enabled` is. Everywhere else a draft is compared with the settings of now through its `sourceKey`, a salted slow hash of the whole connection with its secrets (`server/sources/fingerprint.ts`), also when the application starts. Never store the settings themselves or a plain hash of them. Names, sync options and linking rules do not end a draft; add a setting to `SourceCatalog.settingsOf` when it decides who the people are or where they come from.
- Hold a draft before the change is saved, remove what was read after. The hold (`settings.holds` of the draft, with a random `changing:` in `invalidReason`) is one statement of its own and survives a clean-up that fails and a restart. When it cannot be written, the change is refused, and the application does not start with a configuration that differs from an open draft. Every hold names its change and the store revision the change was saved on top of: only its own change releases it, so a save that failed leaves the draft as it was, whatever is saved next. When nobody said how a change ended, the draft goes on if the store still has that revision, and ends otherwise. Change holds only through `holdDraft` and `releaseDraft`, which lose none when two changes meet.
- Each user is written in one transaction, which checks the account again against what the plan was based on. A mismatch is recorded as `CHANGED_SINCE_REVIEW` and never written anyway.
- Lock the row of the sync before the rows of its items, everywhere. The other order deadlocks with closing an interrupted sync.
- A sync that writes yields to the event loop between users: a synchronous database driver would block every other request.
- Never disable, delete or recreate an account because of what a source says; report it.
- The department plugin is an optional peer. Reach it through its token only, and keep working without the package.

## Verification

Run this package's lint, typecheck, tests and build, and those of the example. Run the server tests on every database you can reach, one at a time: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-plugin-user-sync test`. Concurrency errors, such as two syncs starting at once, only show on PostgreSQL and MySQL.
