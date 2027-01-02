# SQL manager

This optional plugin lists saved queries under **Settings → SQL manager** in both clients. It requires the Flow Engine and ACL versions that support `flowSql.title` and saved SQL role grants.

## View and rename queries

Search by name, UID or SQL text. The SQL manager and the SQL tab in Roles & Permissions use the same name from `flowSql.title`. An unnamed query displays its UID. Queries can share a name and keep separate permissions.

You can change only the name of a chart or RunJS query. The UID, SQL text, data source and role grants are read-only. Open a query to see its SQL with syntax highlighting. Select **Copy SQL** to copy the entire statement, including indentation and line breaks.

SQL manager cannot create or run queries. Use the chart editor or the original script to save SQL.

Saving chart SQL again with a configured card title can replace the name. Scripts can pass `title` to `ctx.sql.save()`. Omitting it keeps the current name. An empty string clears the name.

## Delete unused queries

Chart queries have no delete action. For other queries, check for scripts that build a UID at runtime or read it from business data before confirming deletion. The server cannot reliably detect those references. If a script still needs a deleted query, its next call will fail.

When you confirm, the server checks for a model with the same UID and explicit references in saved model settings, including popup and template models. It checks SQL UID fields and quoted UIDs in SQL-related scripts without running the code. An exact quoted string in such a script can also trigger the check when it serves another purpose.

If a reference is found, the message identifies the SQL UID and model UID. The whole selection is kept. A role grant alone does not block deletion. Deleting a query also removes its grants.

## Access

- The SQL manager setting grants access to query text, data sources and the current access list. Grant it only to trusted catalog readers.
- Renaming and deleting queries also require the existing `flowSql:save` permission.
- To grant execution, open **Users & Permissions → Roles & Permissions → SQL**. Both charts and RunJS queries use role grants by SQL UID. Menu permissions control page access. Renaming a query leaves its grants intact.

## Upgrade

Run the normal database upgrade. If you previously installed the SQL manager with a separate names table, the upgrade copies names to matching query records by ID, keeps existing nonempty names in `flowSql.title` and removes the old table. Disabling SQL manager leaves names and execution checks in Flow Engine.

When you upgrade Flow Engine and SQL manager together, the upgrade imports saved names first. It then fills unnamed chart queries from the title of the chart with the same UID. Unnamed RunJS queries keep showing their UID. You can name them here or pass `title` to `ctx.sql.save()`.

When upgrading from a version without SQL role grants, existing roles keep access to all previously saved queries. Review those grants in the SQL tab. Existing grants and revocations survive later upgrades. New roles and new queries start unchecked. Root and users who may run raw SQL can run all saved queries.
