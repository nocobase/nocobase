# Switch from Organization to Department

The OSS and Pro repositories have removed `@nocobase/app-plugin-organization` and `@nocobase/app-plugin-organization-pro`, respectively. New Default applications register `@nocobase/app-plugin-department`. Both directories own `/api/departments`, so Department refuses to start alongside Organization. No migration automatically transfers Organization records.

1. Back up the existing database and preserve the old tables and migration history. Inventory the tree, memberships, primary departments, heads, role assignments, record scopes and application code that uses the old directory. Agree on a mapping and rollback plan before changing registrations.
2. Rehearse on a separate database copy. Remove the old dependencies and both client and server registrations, then adopt the template's Department dependency and registrations. Run `pnpm install` and `pnpm nocobase db apply`. Follow the installed Department Skill to implement the agreed mapping.
3. Verify the tree, memberships and heads as an administrator. Compare role grants and visible records for representative users, including users outside the mapped departments. Resolve any differences before repeating the cutover in production. Record the mapping, migrations and verification results in the upgrade record.
