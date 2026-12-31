# User sync maintenance

Follow the repository `AGENTS.md` and `packages/app/app-skills/skills/nocobase-app-plugin-development/SKILL.md`; its references own the shared plugin, dependency, API, i18n and testing rules. How to write a source plugin belongs in `skills/nocobase-app-plugin-user-sync/`.

## Module boundaries

- `server/source-types.ts` and `client/source-types.ts` are the public, experimental interface of source plugins. Changing a name or a field there breaks other plugins: change the Skill and `examples/hr/` with it.
- `server/sources/service.ts` owns every rule about a source. Routes only check access and translate to HTTP; pages only save a round trip and are never the check.
- `server/sync/service.ts` owns a sync from its start to its history. `server/plan/` decides what happens to each user, from data alone and without a database, so test matching and naming rules there. `server/sync/account-writer.ts` is the only code that writes accounts, and `server/sync/department-writer.ts` the only code that writes departments and memberships.
- `shared/` holds what the routes and the pages exchange. It imports nothing from `server/` or `client/`.
- `examples/hr/` is example source, for demonstrations and tests. It imports only what the package exports, so that it can be copied into an application, and nothing in `server/` or `client/` imports it. Keep it out of `exports`, `files` and the build.
- `client/components/` is copied from the application template. Update it from there instead of changing a copy.

## Invariants

- Never return, log or put into an error message what a source plugin declared as `secret`, nor the message of an unexpected error of a source: it can contain an address or a credential.
- A saved secret goes only to servers it was saved for. Compare the servers before anything is contacted, in a test too.
- Once data was written for a source, its connection mode, authenticator and `identityFields` are fixed: another directory would match its external IDs to the wrong people.
- Deleting a source removes its settings and links only. Accounts, departments and history stay.
- Nothing but the draft of a sync is written before the confirmation, and only the plan version the administrator saw can be confirmed.
- A draft that can no longer be confirmed keeps only its reason: `closeDraft` clears what was read, the review base and the counts, and deletes the items in one transaction. Whatever saves something read checks in the same statement that the draft is still valid.
- Each user is written in one transaction, which checks the account again against what the plan was based on. A mismatch is recorded as `CHANGED_SINCE_REVIEW` and never written anyway.
- Lock the row of the sync before the rows of its items, everywhere. The other order deadlocks with closing an interrupted sync.
- A sync that writes yields to the event loop between users: a synchronous database driver would block every other request.
- Never disable, delete or recreate an account because of what a source says; report it.
- The department plugin is an optional peer. Reach it through `server/sources/departments.ts` only, which uses its tokens, and keep working without the package. `assignments()` there reads the table `departmentAssignments`, because no service of the plugin returns the ID of a membership together with when it started: check it when that table changes.
- Departments and memberships are written in one `mutate()`, which holds the lock of the department directory. Do nothing slow in it, and skip it when nothing changes: everybody else who changes a department waits, and gives up after ten seconds. The limits in `server/plan/snapshot.ts` follow from how long it takes; measure again on PostgreSQL and MySQL before raising them, with up-to-date table statistics, and with the change log of the Enterprise plugin.
- The department a source asks for is created when the source is saved, never taken over from somebody else. The configuration cannot join the transaction of the department directory, so it is saved first and taken back when the department cannot be created: the other order would leave a department nobody knows of. A record of a deleted department counts as none. `ensureDepartment` in `server/sources/service.ts` is the only way to create it, for a save and for a confirmed sync alike, and a sync calls it before it writes any account.
- A membership is only ended when this source created it (`userSyncUsers.assignmentIds`). When a department of a user is left out, all memberships of the user stay as they are.
- What has to be reviewed does not depend on what is chosen, so that a choice never makes another question appear.

## Verification

Run this package's lint, typecheck, tests and build; they cover the example too. Run the server tests on every database you can reach, one at a time: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-plugin-user-sync test`. Concurrency errors, such as two syncs starting at once, only show on PostgreSQL and MySQL.
