# @nocobase/app-plugin-table-views

Personal table settings for server-paged lists: each person arranges a table's columns (order, visibility, display names, widths, frozen leading columns), its sort, the conditions it opens with, its row height and rows per page, and exports the rows it shows as CSV. Someone with the publish permission can make their arrangement everyone's default. A table offers this only when the application registers it; nothing else in the application changes.

## What it stores

One table, `tableViews`, created by the plugin's migrations when the application registers the plugin. It holds at most one row per person and table (`scope = 'personal'`) and at most one everyone default per table (`scope = 'default'`, `ownerId = '*'`), which a unique index on `(tableKey, scope, ownerId)` enforces on every supported database. Saving creates the row or replaces its configuration; restoring the default deletes it. The columns `name`, `sort`, `audience` and `isDefault` predate this design and are written with fixed values and never read.

`202612030001_table_views_one_per_person` brings a database left by the earlier saved-views design to this shape: it deletes shared views, keeps each person's settings in effect (their default personal view, the newest if several are) and each table's newest everyone default, deletes every other row and adds the unique index. Its `down` replaces the unique index with the earlier plain one; the deleted rows are not restored.

## HTTP API

Every path requires a signed-in person and a registered table they may open; an unknown table answers `404 TABLE_NOT_FOUND`. Writes take an `Idempotency-Key`.

| Method and path                        | Permission | Does                                                                    |
| -------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| `GET /api/tableViewSettings?table=`    | read       | The person's settings, the everyone default and both permission answers |
| `PUT /api/tableViewSettings`           | customize  | Creates or replaces the person's settings                               |
| `DELETE /api/tableViewSettings?table=` | customize  | Deletes the person's settings                                           |
| `PUT /api/tableViewDefaults`           | publish    | Creates or replaces the everyone default                                |
| `DELETE /api/tableViewDefaults?table=` | publish    | Deletes the everyone default                                            |

A refused permission answers `403` with `TABLE_VIEW_CUSTOMIZE_DENIED` or `TABLE_VIEW_PUBLISH_DENIED`; conditions or sort outside the table's allow list answer `400 TABLE_VIEW_FIELD_NOT_ALLOWED`, `TABLE_VIEW_FILTER_VALUE_INVALID` or `TABLE_VIEW_QUERY_INVALID`.

## Server exports (`./server`)

- `defineTableSource({ key, fields })`: the table's allow list, shared with the browser through `./shared`. `key` looks like `<area>.<table>`; each field names its type, the filter operators it accepts and whether it sorts.
- `tableViewSourcesToken`: the registry. `register(source, access)` in a provider's `boot()` returns the function that removes it in `shutdown()`.
- `operationTableViewAccess({ read, customize?, publish? })`: access from permission checks. `read` is the check the table's own list makes; `customize` and `publish` default to the operations below.
- `registerTableViewPermissions(authz, { section? })`: lists "Use table settings" and "Set everyone's table default" (resource `tableViews`, actions `customize` and `publish`) in the permission workspace, under Business › Table settings unless `section` names another subsection. For an application without operations of its own; an application with its own operations passes them to its access instead.
- `parseViewQuery(source, query)`, `viewFilter(source, query)`, `viewSort(sort, { tiebreak?, fallback? })`: read a list endpoint's `filter`, `orderBy` and `search` parameters against the allow list and turn them into a Repository `filter` and `sort`. A field or operator outside the allow list is refused, never ignored.

## Client exports (`./client`)

- The default export is the client plugin factory; it loads this plugin's translations.
- `useTableViews({ source, columns, defaultSort?, defaultPageSize?, export?, search? })` answers `request`, which the page sends to its list endpoint, and `tableProps`, which it spreads into the application's `DataTable` with its own `data` and `rowCount`.
- `tableProps` uses the `DataTable` props `views`, `conditions` and `searchBox`, documented in the UI Library catalog. The plugin never imports the application's `DataTable`; `tests/client/table-views.test.tsx` renders the default template's copy to hold both sides of that contract.
- The result of a save is a toast through the application's toaster; a failed one offers Retry until the table is left. While the settings drawer is open, it keeps the application's toasts (`[data-slot='toast-viewport']`, as in the default template) above its footer.

The `nocobase-app-plugin-table-views` Skill describes when and how an application turns table settings on.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-table-views lint
pnpm --filter @nocobase/app-plugin-table-views typecheck
pnpm --filter @nocobase/app-plugin-table-views test
pnpm --filter @nocobase/app-plugin-table-views build
pnpm test:db postgres --filter @nocobase/app-plugin-table-views
```

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject table-views --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject table-views tableViewsGetSettings`. The application loads its copy in place of the original.

This plugin contributes no route pages.
