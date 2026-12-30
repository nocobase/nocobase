---
'@nocobase/app-plugin-user-sync': patch
---

End a sync that was not confirmed as soon as the authenticator, the external ID or the connection of its source is changed, also when the authenticator is changed in Authentication or with a `config` command. What was read is removed at once, and changing the settings back no longer lets the old sync be confirmed. A new password or key, also one from a configuration file, is noticed when the application starts. The sync is marked in the database before such a change is saved or loaded, so it stays over even when removing what was read fails and the application is started again. If it cannot be marked, the change is refused. When a change is not saved, the sync goes on as before.
