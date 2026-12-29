---
'@nocobase/app-plugin-user-sync': minor
---

Add the user sync plugin. System settings › User sync connects external directories as sync sources: an administrator adds, edits and deletes sources, links one to an authenticator or gives it its own connection, and tests that connection.

- Kinds of sources come from other plugins, through `userSyncSourceTypesToken`. This interface is experimental. The plugin's Skill explains how to write a source plugin.
- Secrets are encrypted and never shown again. They have to be entered again when a server address changes.
- The list names what is wrong with a source, such as a plugin that is not enabled or an authenticator that was removed.
- A migration creates the tables that syncing uses. Reading a source and writing users and departments is not part of this version.
