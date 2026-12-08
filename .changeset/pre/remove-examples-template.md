---
'@nocobase/create-app': minor
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
'@nocobase/app-server': patch
'@nocobase/app-cli': patch
'@nocobase/db-mssql': patch
'@nocobase/db-mysql': patch
'@nocobase/db-oracle': patch
'@nocobase/db-postgres': patch
'@nocobase/realtime': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-table-views': patch
'@nocobase/app-plugin-users': patch
'@nocobase/app-plugin-template-print-example': patch
---

Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
