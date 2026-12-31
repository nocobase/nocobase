# Reconcile primary departments

Department maintains user.departmentId. Never write it through account or profile forms. After external sync or first activation, verify assignments and run `department users sync-primary` through the authenticated application CLI. Check the generated help first. Preview with POST /api/departments/users/syncPrimaryDepartments using {"dryRun":true} and department.manage. Review the count and up to 20 examples, then apply with {"dryRun":false} and repeat the preview to confirm zero differences.

The default physical names are `user.department_id` and `department_assignments`. Adapt them if your database uses a prefix or overrides.

For an isolated maintenance copy, compare equivalent updates for [PostgreSQL](sql/primary-postgres.sql), [MySQL](sql/primary-mysql.sql), [SQLite](sql/primary-sqlite.sql) and [SQL Server](sql/primary-mssql.sql). Check physical names and back up first. Require exactly one primary per person with current assignments. Stop on duplicates or missing primaries. Only nondeleted people are updated. Ended assignments are ignored and people without an assignment receive null. Direct SQL bypasses application locks and permission refresh. Use the application command for live reconciliation.
