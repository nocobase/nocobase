---
name: nocobase-app-plugin-department
description: Integrate Community Department in NocoBase 3 with business records, role scopes, personnel selection, department filters and primary department reconciliation.
---

# Connect a business application to Department

New Default applications already register `@nocobase/app-plugin-department`. In a custom application, install it and register its default server export after Users and its client factory after Users. Run `pnpm nocobase db apply` after registration and `pnpm nocobase skills sync` after package changes. Community works alone.

Check the installed exports, migrations and authenticated OpenAPI document before using these recipes.

For existing Organization applications, keep the original configuration until cutover. Back up and rehearse in a separate database. Stop writes and disable both legacy registrations on both sides before enabling Department. Neither uninstall nor data conversion is automatic. Recreate the directory and map old identifiers explicitly. Preserve the original data and restore the matching database and registrations together on rollback.

1. [Mount pages and grant access](references/pages-and-menu.md). Create departments and assign members before adapting records. The same reference covers showing the pages over another source or read-only, taking over saving, adding a tab and keeping drawers to one region.
2. [Reconcile primary departments](references/primary-department.md) and [add the fixed field](references/business-department-field.md).
3. [Set the field on writes](references/create-records.md) and [backfill existing records](references/backfill.md).
4. [Grant record scopes](references/authorize-by-department.md) and [filter lists](references/filter-lists.md).
5. [Resolve people and reporting lines](references/approval-queries.md).

## Combine directory edits

Import `readDirectory`, `departmentOperations` and `checkDirectory` from
`@nocobase/app-plugin-department/server/directory-operations`. Read the full
directory with `await readDirectory(container, connection)`, then work on a
`structuredClone` of it. Operations edit that copy in memory. Supply IDs for
new departments and titles. Pass a usage lookup to `deleteJobTitle`, including
historical assignments. Compare the original and the copy with
`checkDirectory(before, after)` to get all problems (reason, affected IDs and
metadata). Reporting chains contain user IDs.

For a write, resolve `departmentExtensionsToken` and apply edits to the fresh draft in `extensions.mutate`. Check permissions and validate inputs first. For one department, call `extensions.removeDepartment(draft, id, { members, records })`.

For multiple departments, call `extensions.removeDepartments(draft, removals)` once so the batch shares one set of indexes. Build `removals` as a `Map` from department ID to `{ members, records }`. The method processes entries in insertion order, so put children before their parent. Each removal sees the updated draft, including members transferred in by earlier entries.

In `members`, map each current user ID to `'leave'` or `{ departmentId }`. A missing entry raises `MEMBER_DISPOSITION_REQUIRED` unless you pass `'leave'` as the third argument to `removeDepartments`. Archive records with `{ mode: 'archive' }` or use `{ mode: 'transfer', departmentId }` with a destination that remains in the directory.

Never delete department keys directly. Both methods record removals and carry transferred titles. Only trusted server code may add independently verified user, department and title triples to `carriedAssignments` to retain disabled titles.
