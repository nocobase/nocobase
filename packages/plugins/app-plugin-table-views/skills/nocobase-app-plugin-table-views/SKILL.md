---
name: nocobase-app-plugin-table-views
description: Turn on personal table settings (columns, widths, sort, default filter, row height, rows per page, CSV export and an everyone default) for a business list in a NocoBase App, and decide when to offer them. Use when a customer asks for custom columns, personal table settings, a default filter or column export on a list, or when delivering a server-paged business list. Do not use for picker dialogs, detail-page sub-tables or small settings lists.
---

# Table settings

`@nocobase/app-plugin-table-views` is preinstalled in new Apps and kept in `devDependencies` after an upgrade, but it is **not registered**: until an App needs it there is no `tableViews` table, no route, no permission and no request. Upgrading never turns it on.

## When to use it

Turn it on only for a list the customer asked for, or agreed to after you asked. Without such a request, do not register the plugin and do not integrate any table.

When you deliver a business list, offer it once in plain words ("This list can let each person choose their columns, sort and default filter, and export what they see. Do you want that?") and wait for the answer. Offer it for:

- A main list of a business object people work through every day: a ledger, orders, tickets, requests, assets, contracts.
- Paged on the server, usually more than one page of rows, with several columns people would hide, reorder or filter differently.

Do not offer it for picker dialogs, sub-tables inside a detail page, settings or configuration lists, dashboards or short fixed lists. Never integrate a table the customer did not ask for.

## Turn it on

1. **App**, once: `pnpm nocobase plugin register table-views`. This moves the package to `dependencies`, adds the server and client plugin and runs its migrations on the next start.
2. **Permissions**, once, in an App without its own operations for this: in a provider's `boot()`, call `registerTableViewPermissions(authz)` from `@nocobase/app-plugin-table-views/server`. "Use table settings" and "Set everyone's table default" then appear under Business › Table settings on the Roles and permissions page. An App that already has its own operations (a portal, say) passes those to its access instead and skips this step.
3. **Table**, for each list the customer asked for:
   - In shared code, declare the allow list with `defineTableSource({ key: '<area>.<table>', fields })`. List only fields the list endpoint already filters or sorts by, each with the operators it supports (`string`: `eq`, `ne`, `contains`; `enum` with its `values`; `number`, `date`, `datetime`, `datetimeTz`: `gte`, `lte`; `user`: `eq`, `ne`). Do not widen what the list could do before.
   - In the server provider's `boot()`, register it: `const release = container.resolve(tableViewSourcesToken).register(source, operationTableViewAccess({ read: <the check the list route makes> }))`, and call `release()` in `shutdown()`.
   - In the list route, read the query with `parseViewQuery(source, c.req.valid('query'))` and pass `viewFilter(source, query)` and `viewSort(query.sort, { tiebreak: 'id', fallback })` to the Repository, inside the same permission policy the route already applies. Accept `filter`, `orderBy` and `search` query parameters.
   - In the page, call `useTableViews({ source, columns, defaultSort, defaultPageSize, export })` from `@nocobase/app-plugin-table-views/client`, send its `request` (`page`, `pageSize`, `filter`, `orderBy`, `search`) to the list endpoint, and spread `tableProps` into `DataTable` with `data` and `rowCount`.
   - The NocoBase Examples template's procurement list is a complete integration: `shared/procurement-table.ts`, `server/providers/procurement-table-views.ts`, `server/routes/procurement-table-views.ts` and `client/pages/procurement/table-views.tsx`. It keeps its plain list until the plugin is registered, because Examples ships with it unregistered; an App integrating a table for a customer who asked needs no such switch.
4. **Old Apps**: the `DataTable` props `views`, `conditions` and `searchBox` came with a later template. If the App's `client/components/data-table/` lacks them, merge the UI Library's current `data-table` source into the App's copy first, keeping the App's own changes, as the `nocobase-app-upgrade` Skill describes.

## Ownership

The plugin owns the `tableViews` table, the `/api/tableViewSettings` and `/api/tableViewDefaults` routes, the settings drawer and toolbar buttons. The App owns each table's allow list, its list endpoint, its access checks and its `DataTable` copy. People store their own settings; there is at most one per person and table, and one everyone default per table.

## Verification

- Without the customize permission the "Table settings" button does not show and `PUT /api/tableViewSettings` answers `403`.
- With it, hiding a column, dragging a column's width or setting a default filter survives a reload; "Restore defaults" brings the table back.
- With the publish permission, "Set as default for everyone" changes what a person without their own settings sees.
- "Export" downloads the rows the table currently shows, with its visible columns.
- A list that was not integrated looks and behaves exactly as before.
