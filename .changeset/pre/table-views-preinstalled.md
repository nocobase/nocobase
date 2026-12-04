---
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-table-views': patch
---

Preinstall `@nocobase/app-plugin-table-views` (personal table settings) in the Default and Examples templates without registering it, so new and upgraded applications look and behave exactly as before: no `tableViews` table, no route, no permission and no request until `pnpm nocobase plugin register table-views`. The plugin's Skill arrives with it and says which lists to offer table settings for and how to turn them on. In Examples, the procurement list shows personal table settings, export and the Business › Table settings permissions once the plugin is registered, and its plain list until then. The `nocobase-app-development` Skill points list pages to the plugin, and the `nocobase-app-upgrade` Skill keeps the plugin unregistered during an upgrade and merges the `DataTable` extension props only when a table turns the settings on. The Default and Examples DataTable tests now compare the table without the extension props with its markup from before them.
