# SQL manager

This optional plugin lists saved queries under **Settings → SQL manager** in both clients. It requires the Flow Engine and ACL versions that support `flowSql.title` and saved SQL role grants.

## View and rename queries

Search by name, UID or SQL text. The SQL manager and the SQL tab in Roles & Permissions use the same name from `flowSql.title`. An unnamed query displays its UID. Queries can share a name and keep separate permissions.

You can change only the name of a chart or RunJS query. The UID, SQL text, data source and role grants are read-only. Open a query to see its SQL with syntax highlighting. Select **Copy SQL** to copy the entire statement, including indentation and line breaks.

SQL manager cannot create or run queries. Use the chart editor or the original script to save SQL.

Saving chart SQL again with a configured card title can replace the name. Scripts can pass `title` to `ctx.sql.save()`. Omitting it keeps the current name. An empty string clears the name.

## Delete unused queries

Chart queries cannot be deleted from SQL manager. Changing the search term clears the selection for bulk deletion.

SQL manager asks for confirmation before deleting one or more queries. It does not check for references. Make sure blocks, popups, templates and scripts no longer use the selected queries, including calls that build UIDs at runtime.

Deleting a query removes its role grants and leaves blocks and scripts unchanged. Calls to a deleted query report that the SQL does not exist and include its UID. If the query exists but the current role lacks permission, the message asks the user to request access.

## Access

- The SQL manager setting grants access to query text, data sources and the current access list. Grant it only to trusted catalog readers.
- Renaming and deleting queries also require the existing `flowSql:save` permission.
- To grant execution, open **Users & Permissions → Roles & Permissions → SQL**. Both charts and RunJS queries use role grants by SQL UID. Menu permissions control page access. Renaming a query leaves its grants intact.

## Upgrade

During the normal database upgrade, Flow Engine fills unnamed chart queries from the title of the chart with the same UID. Unnamed RunJS queries keep showing their UID. You can name them here or pass `title` to `ctx.sql.save()`. Disabling SQL manager leaves names and execution checks in Flow Engine.

When upgrading from a version without SQL role grants, existing roles keep access to all previously saved queries. Review those grants in the SQL tab. Existing grants and revocations survive later upgrades. New roles and new queries start unchecked. Root and users who may run raw SQL can run all saved queries.
