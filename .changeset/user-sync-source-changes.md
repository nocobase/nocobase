---
'@nocobase/app-plugin-user-sync': patch
---

End a sync that was not confirmed as soon as the authenticator, the external ID or the connection of its source is changed, also when the authenticator is changed in Authentication or with a `config` command. What was read is removed at once, and changing the settings back no longer lets the old sync be confirmed. A new password or key, also one from a configuration file, is noticed when the application starts. When such a change cannot be saved, the sync goes on as before.
