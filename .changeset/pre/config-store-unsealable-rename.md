---
"@nocobase/config": minor
"@nocobase/app-server": minor
"@nocobase/app-plugin-config": minor
"@nocobase/app-cli": patch
"@nocobase/app-skills": patch
---

A sealed configuration store value that the configured secrets keys cannot open, or plain text stored at a secret path, no longer stops the application: the path falls back to the value below the store, startup logs `CONFIG_STORE_UNSEALABLE` with only the path and reason, `config check` lists the path with a fix, and setting or unsetting the path replaces the entry without opening it. `@nocobase/app-plugin-config/server` exports `renameConfigStoreEntry()` and `removeConfigStoreEntry()` for plugin migrations that rename or remove a writable field, migrations can resolve the secrets service, and the plugin development Skill requires such a migration in the same change.
