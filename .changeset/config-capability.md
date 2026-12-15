---
'@nocobase/app-server': minor
'@nocobase/app-plugin-config': minor
'@nocobase/app-template-default': minor
'@nocobase/app-cli': patch
'@nocobase/app-client': patch
'@nocobase/app-skills': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification': patch
'@nocobase/app-installer': patch
'@nocobase/drive': patch
---

Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

`FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.
