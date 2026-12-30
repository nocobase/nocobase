# @nocobase/app-plugin-user-sync

Adds System settings › User sync, where an administrator connects external directories as sync sources. The plugin contains no source of its own: each kind of source comes from another plugin, and without one the page only explains that.

The plugin is not preinstalled. Register it together with a plugin that provides a source:

```bash
pnpm nocobase plugin register user-sync
```

## What it does now

- Add, edit and delete sources. Each source names its directory, chooses whether to sync users, departments or both, and says how existing accounts are linked.
- Connect a source through an authenticator from System settings › Authentication, or with connection settings of its own, as far as its plugin supports either. One authenticator serves one source.
- Test the connection of a source with its own settings, including settings that are not saved yet.
- Say on the list why a source cannot be used: its plugin is not enabled, its authenticator was removed, the attribute of its external ID was changed, its parent department was deleted, or the department plugin is not enabled.
- Sync the users of a source: read them, review the ones that may already have an account, preview every change, and write only after a confirmation.
- Keep a history of every confirmed sync, with what happened to each user.

Departments can be chosen in the settings of a source, but are not read or written yet. A source that only syncs departments cannot start.

## A sync

1. **Read.** The server reads everything from the source in the background and checks it. An incomplete or invalid answer ends the sync.
2. **Review users.** A user of the source is matched by its external ID first, then by username and email. When the name matches too, an existing account is linked automatically. Everybody else who matches an account is listed, and is ignored this time unless the administrator links them, creates an account or always ignores them.
3. **Preview.** Lists what is created, linked, updated and ignored, with reasons. Nothing is written before the confirmation, and leaving the page cancels the sync.
4. **Write.** Each user is written in a transaction of its own and checked again right before. One that changed after the preview is reported as an error and handled by the next sync; the others are not affected. Writing goes on when the page is left.

A person who is missing from the source or disabled there is only reported. A sync never disables or deletes an account.

A sync that was not confirmed ends when the authenticator, the external ID or the connection of its source is changed, or when the source is deleted. What was read is removed at once, and changing the settings back does not bring it back: start the sync again. Renaming the source or its authenticator, its sync options, its linking rules and how the authenticator treats accounts have no such effect: a sync goes on with the settings it started with. The same holds for changes saved with `nocobase config set`, `config unset`, `config store import` and `config store clear`, and for changes of the configuration file, once the application loads it again or starts.

Before such a change is saved or loaded, the sync is marked in the database. If the database refuses that, the change is refused as well and the old settings stay in use; try again once the database works. For the same reason the application does not start when its settings differ from those of an unconfirmed sync that cannot be marked. A change that was not saved leaves the sync as it was. When a command is killed while it saves, the sync answers that other settings are being saved for up to 30 seconds. After that it goes on if nothing was saved, and otherwise has to be started again.

Only one source is written at a time in an application. Starting a sync replaces one of the same source that was not confirmed yet. When the server stops while writing, what was written stays, and the sync is closed as failed once its deadline has passed and somebody opens the list or starts another one.

## Settings

Sources are saved in the application's configuration under `userSync.sources` and apply immediately. The connection settings of a source are encrypted as a whole. A secret is never sent back to the page, and leaving it empty keeps the saved one. When a server address changes, every secret has to be entered again, for a save as well as for a test: otherwise a saved password could be sent to another server.

An application that cannot save configuration shows the sources and offers no change.

## Permission

Every page and route needs a signed-in person who may manage user sync: the `userSync` resource with the `manage` action, on Roles & permissions. API keys and agents have it only when somebody grants it to them explicitly.

## Departments

Syncing departments needs `@nocobase/app-plugin-department`, an optional peer. Without it a source can only sync users.

## Writing a source plugin

The interface is experimental. The Plugin Skill in `skills/nocobase-app-plugin-user-sync/` explains it, and `packages/examples/app-plugin-user-sync-example` in the NocoBase repository is the smallest complete source plugin.
