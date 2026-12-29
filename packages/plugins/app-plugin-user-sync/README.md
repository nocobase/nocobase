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
- Say on the list why a source cannot be used: its plugin is not enabled, its authenticator was removed, its parent department was deleted, or the department plugin is not enabled.

Reading a source and writing users and departments is not part of this version. The tables for it exist, so that a source whose data was written keeps pointing at the same directory.

## Settings

Sources are saved in the application's configuration under `userSync.sources` and apply immediately. The connection settings of a source are encrypted as a whole. A secret is never sent back to the page, and leaving it empty keeps the saved one. When a server address changes, every secret has to be entered again, for a save as well as for a test: otherwise a saved password could be sent to another server.

An application that cannot save configuration shows the sources and offers no change.

## Permission

Every page and route needs a signed-in person who may manage user sync: the `userSync` resource with the `manage` action, on Roles & permissions. API keys and agents have it only when somebody grants it to them explicitly.

## Departments

Syncing departments needs `@nocobase/app-plugin-department`, an optional peer. Without it a source can only sync users.

## Writing a source plugin

The interface is experimental. The Plugin Skill in `skills/nocobase-app-plugin-user-sync/` explains it, and `packages/examples/app-plugin-user-sync-example` in the NocoBase repository is the smallest complete source plugin.
