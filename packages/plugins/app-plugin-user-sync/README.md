# @nocobase/app-plugin-user-sync

Adds System settings › User sync, where an administrator connects external directories as sync sources. The plugin contains no source of its own: each kind of source comes from another plugin, and without one the page only explains that. `@nocobase/app-plugin-auth-ldap` provides LDAP / Active Directory.

The plugin is not preinstalled. Register it together with a plugin that provides a source:

```bash
pnpm nocobase plugin register user-sync
```

## What it does now

- Add, edit and delete sources. Each source names its directory, chooses whether to sync users, departments or both, and says how existing accounts are linked.
- Connect a source through an authenticator from System settings › Authentication, or with connection settings of its own, as far as its plugin supports either. One authenticator serves one source.
- Test the connection of a source with its own settings, including settings that are not saved yet.
- Say on the list why a source cannot be used: its settings cannot be decrypted, its plugin is not enabled, its authenticator was removed, the attribute of its external ID was changed, its parent department was deleted, or the department plugin is not enabled.
- Sync the users and departments of a source: read them, review the departments whose name is taken and the users who may already have an account, preview every change, and write only after a confirmation.
- Keep a history of every confirmed sync, with what happened to each department and user.

## A sync

1. **Read.** The server reads everything from the source in the background and checks it. An incomplete or invalid answer ends the sync. One sync reads up to 10,000 users and 2,500 departments; split a larger directory into several sources, for example by the part of the directory each one reads.
2. **Review departments.** Two departments in the same place cannot have the same name. Where an existing one has the name of a department of the source, the administrator gives the existing one another name, or ignores the department of the source this time or always. One that another source syncs cannot be renamed.
3. **Review users.** A user of the source is matched by its external ID first, then by username and email. When the name matches too, an existing account is linked automatically. Everybody else who matches an account is listed, and is ignored this time unless the administrator links them, creates an account or always ignores them.
4. **Preview.** Shows the departments as a tree the way they are after the sync, and lists what is created, linked, updated and ignored, with reasons. Nothing is written before the confirmation, and leaving the page cancels the sync.
5. **Write.** The department to create for the source is made sure of first, so that nothing is written when its name is taken. Each user is written in a transaction of its own and checked again right before. One that changed after the preview is reported as an error and handled by the next sync; the others are not affected. Departments and memberships follow in one transaction, because the department plugin locks its directory while it changes: they are written together or not at all. When they fail, the accounts stay and the next sync writes the departments.

The steps for departments or users are left out when the source does not sync them. Writing goes on when the page is left.

A person who is missing from the source or disabled there is only reported. A sync never disables or deletes an account.

Only one source is written at a time in an application. Starting a sync replaces one of the same source that was not confirmed yet. When the server stops while writing, what was written stays, and the sync is closed as failed once its deadline has passed and somebody opens the list or starts another one.

## Settings

Manage sources in System settings › User sync. Saves take effect immediately in the `userSyncSources` table. The connection settings of a source are encrypted as a whole. A secret is never sent back to the page, and leaving it empty keeps the saved one. When a server address changes, every secret has to be entered again, for a save as well as for a test: otherwise a saved password could be sent to another server.

Deleting an authenticator leaves its sources unavailable. Restore the same name, type and external ID attribute to resume syncing. Changing that attribute asks for confirmation only for linked accounts.

### Upgrading from configuration storage

Stop all instances and back up the database, configuration and secrets keys together. Remove file or environment definitions of `userSync.sources` before starting the new version. Sources defined only there must be added on the page. If they have existing links, first materialize the complete settings under their original IDs in the old database store using the old version, then verify them without the file overrides. Recreating a source on the page gives it a new ID.

Run `pnpm nocobase db apply` with the original keys. Migration `202612310001_create_user_sync_sources` moves database store entries and removes the old paths, keeping IDs and links. It encrypts connection and option fields even for unavailable plugins. If the migration reports incomplete settings, complete the source in the old database store and retry. Check the source list and preview a sync before resuming writes. For a custom store, transfer the entries into the database store before upgrading.

When rotating encryption keys, keep the user sync plugin registered. Keep the previous keys until `pnpm nocobase secrets rotate` has finished and `pnpm nocobase secrets status` shows no values left to reseal. If a source cannot be decrypted, restore the matching key before trying to edit or sync it. Deleting the source removes its settings and links.

To roll back, stop writes and check `pnpm nocobase db rollback --dry-run`. If only this migration is listed, run `pnpm nocobase db rollback` with the new code and keys, then restore the old code. Otherwise restore the matching backup as a unit. Rollback needs the configuration tables, enough space in the store and no conflicting source entries.

## Permission

Every page and route needs a signed-in person who may manage user sync: the `userSync` resource with the `manage` action, on Roles & permissions. API keys and agents have it only when somebody grants it to them explicitly.

## Departments

Syncing departments needs `@nocobase/app-plugin-department`, an optional peer. Without it a source can only sync users.

- A department is recognized by its external ID, so renaming or moving it in the source changes the same department here. Its members, leader and permissions stay.
- The **Parent department** of a source says where its departments go. With **Create a department**, saving the source creates one below it for them, before anything is synced. Saving is refused when the parent already has a department with that name. Syncs find the created one again after it was renamed or moved. After it was deleted, the next time the source is saved or a sync is confirmed creates another one; when a different department has the name by then, saving is refused and the sync stops before anything is written, accounts included. Another name or parent in the settings creates another department, and the next sync moves the departments of the source there; the earlier one stays.
- The department a source gives a user becomes the primary one. Memberships added by hand stay as additional ones. When several sources give the same user departments, the one that updates the name and email decides the primary one.
- A department that is missing from the source is only reported. A sync never deletes a department.
- A department moved here goes back to where the source has it. One deleted here is created again.
- Deleting a source, or turning off **Sync departments**, keeps the departments and memberships. They then count as added by hand.

## Writing a source plugin

The interface is experimental. The Plugin Skill in `skills/nocobase-app-plugin-user-sync/` explains it, and `packages/plugins/app-plugin-user-sync/examples/hr` in the NocoBase repository is the smallest complete source, with a stand-in HR system to try it with. The example is not part of the published package, and no application has it unless it adds it.
