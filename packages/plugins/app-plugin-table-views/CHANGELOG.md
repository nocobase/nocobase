# @nocobase/app-plugin-table-views

## 0.1.0-beta.3

### Patch Changes

- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.46

## 0.1.0-beta.2

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [0709d4e]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.1.0-beta.1

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- e90ca5b: Keep newer table settings visible when an earlier automatic save finishes.
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
  - @nocobase/app-server@5.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.29

## 0.1.0-beta.0

### Minor Changes

- 1928595: Add `@nocobase/app-plugin-table-views`, personal table settings for server-paged lists. Each person can arrange a registered table's columns (order, visibility, display names, widths, frozen leading columns), sort, default conditions, row height and rows per page, and export the rows it shows as CSV; someone with the publish permission can make an arrangement everyone's default. The plugin stores at most one record per person and table and one everyone default per table, enforced by a unique index on every supported database, and two first saves at once become one record. `registerTableViewPermissions` lists "Use table settings" and "Set everyone's table default" in the permission workspace of an application without operations of its own, and `operationTableViewAccess` guards a table with permission checks. Applications that ran the earlier saved-views version of this plugin keep each person's settings in effect and each table's newest everyone default; the `202612030001_table_views_one_per_person` migration deletes shared views and every other saved view. The plugin does nothing until an application registers it.

### Patch Changes

- 1928595: Preinstall `@nocobase/app-plugin-table-views` (personal table settings) in the Default and Examples templates without registering it, so new and upgraded applications look and behave exactly as before: no `tableViews` table, no route, no permission and no request until `pnpm nocobase plugin register table-views`. The plugin's Skill arrives with it and says which lists to offer table settings for and how to turn them on. In Examples, the procurement list shows personal table settings, export and the Business › Table settings permissions once the plugin is registered, and its plain list until then. The `nocobase-app-development` Skill points list pages to the plugin, and the `nocobase-app-upgrade` Skill keeps the plugin unregistered during an upgrade and merges the `DataTable` extension props only when a table turns the settings on. The Default and Examples DataTable tests now compare the table without the extension props with its markup from before them.
- @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.44

## 0.0.1

### Patch Changes

- Add the initial plugin scaffold.
