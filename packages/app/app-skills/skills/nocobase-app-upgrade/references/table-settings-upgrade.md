# Table settings upgrades

A TARGET that preinstalls `@nocobase/app-plugin-table-views` (personal table settings) changes nothing at runtime in an upgraded application: an upgrade is not a request to turn the settings on.

## During the upgrade

- Add `@nocobase/app-plugin-table-views` to `devDependencies` at TARGET's published range, as for any other preinstalled plugin. Do not add it to `client/plugins.ts`, `server/plugins.ts` or `cli/plugins.ts`, and do not run `pnpm nocobase plugin register table-views`. An application that already registered it keeps its registration, its `dependencies` entry and its tables.
- Do not merge the DataTable extension points in this upgrade: TARGET's changes to `client/components/data-table/data-table.tsx` and `index.ts`, its new `conditions.tsx`, the `dataTable` keys it adds to `client/locales/system/`, and its matching `tests/client/data-table*.test.tsx` changes and snapshot. The `views`, `conditions` and `searchBox` props are only needed by a table that turns the settings on, so they are merged then. Keep the application's own DataTable changes either way.
- Synchronize Skills as usual; the plugin's `nocobase-app-plugin-table-views` Skill arrives with the preinstalled package.

Verify after starting the upgraded application: `pnpm nocobase plugin inspect table-views` reports it installed and not registered, the database has no `tableViews` table, the API document has no `/api/tableViewSettings` or `/api/tableViewDefaults`, Roles and permissions shows no Table settings section, and the existing lists look and behave as before.

## When the customer later turns it on

Follow the plugin's Skill. Before integrating the first table, check whether the application's `client/components/data-table/data-table.tsx` accepts `views`, `conditions` and `searchBox`. If it does not, merge TARGET's `data-table` source (from the UI Library item or the target Default template) into the application's copy, add `conditions.tsx` and the `dataTable.*` keys it uses from the system locales, and keep the application's own changes to the component. Run the application's existing DataTable tests unchanged before and after the merge: without the new props the table renders and behaves as before. Only then register the plugin and integrate the table the customer asked for.
