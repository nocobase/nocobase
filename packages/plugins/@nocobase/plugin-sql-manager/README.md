# SQL manager

This optional plugin lists saved queries under **Settings → SQL manager** in both clients. It requires the Flow Engine and ACL versions that support `flowSql.title` and saved SQL role grants.

## Query names

Search by name, UID or SQL text. The SQL manager and the SQL tab in Roles & Permissions use the same name from `flowSql.title`. An unnamed query displays its UID. Queries can share a name and keep separate permissions.

You can rename a chart query here. Saving the chart SQL again with a configured card title replaces the name. Scripts can pass `title` to `ctx.sql.save()`. Omitting it keeps the current name. An empty string clears the name.

## Access

- The SQL manager setting grants access to query text, data sources and the current access list. Grant it only to trusted catalog readers.
- Creating, editing and deleting a RunJS query also requires the existing `flowSql:save` permission. Edit chart queries in the chart settings.
- **Test run** runs the statement against the selected data source and requires `flowSql:run`. A statement that changes data takes effect immediately. The result table shows at most 20 rows.
- To grant execution, open **Users & Permissions → Roles & Permissions → SQL**. Both charts and RunJS queries use role grants by SQL UID. Menu permissions control page access. Renaming a query leaves its grants intact.

## Upgrade

Run the normal database upgrade. If you previously installed the SQL manager with a separate names table, the upgrade copies names to matching query records by ID, keeps existing nonempty names in `flowSql.title` and removes the old table. Disabling SQL manager leaves names and execution checks in Flow Engine.

When you upgrade Flow Engine and SQL manager together, the upgrade imports saved names first. It then fills unnamed chart queries from the title of the chart with the same UID. Unnamed RunJS queries keep showing their UID. You can name them here or pass `title` to `ctx.sql.save()`.

When upgrading from a version without SQL role grants, existing roles keep access to all previously saved queries. Review those grants in the SQL tab. Existing grants and revocations survive later upgrades. New roles and new queries start unchecked. Root and users who may run raw SQL can run all saved queries.
