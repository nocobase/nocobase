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
