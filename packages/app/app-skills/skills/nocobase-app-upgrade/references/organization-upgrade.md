# Directory upgrade and cutover

## Preserve an existing Organization application

Organization is deprecated. A template update does not uninstall it, migrate its data or change authorization. Keep the dependency and its existing client and server registrations together, including any matching Enterprise extension. Check existing departments, members, role assignments and historical business records before and after the upgrade. Do not create another directory during an ordinary upgrade.

## Switch directories only as a separate operation

1. Confirm the [Department prerequisites](../../nocobase-app-development/references/department.md) and back up the database, application source and configuration. Rehearse in isolation. Inventory role grants, custom queries, ejected pages and business references. Stop writes before cutover.
2. Disable Organization and its Enterprise extension on both sides before registering Department. Never allow both directories to maintain user.departmentId. Keep the old tables. There is no automatic conversion. An empty new directory can coexist with stale primary IDs on accounts.
3. Apply the new migrations, recreate departments and assignments, then reconcile primary departments. Use the installed `department users sync-primary` command after a dry run. Map historical IDs explicitly, reconcile business records and compare owner and department visibility with the backup. Recreate any required access rules deliberately. Legacy department role assignments do not transfer.
4. Reopen writes only after the checks pass. On rollback stop writes, disable Department and restore the matching database and application snapshot together. Reconcile any intervening writes separately.

## Restore a legacy installation

Use the following checks only for an application that already depends on Organization. Skip the empty-tree assertions when restoring data and compare with the saved directory instead.

### Restore missing registrations

1. Search the application for its own department or membership tables, routes and record scopes. If it has them, agree with the user whether to migrate to Organization or keep the application's model. Never run both trees side by side.
2. Add the package and register it once on each side: `pnpm nocobase plugin register @nocobase/app-plugin-organization`. Keep it after Authentication, Authorization and Users in `server/plugins.ts` and after Users in `client/plugins.ts`. Check that neither file imports or calls it twice, including a copy merged from the template.
3. Run `pnpm install`, then `pnpm nocobase db apply` (by default `pnpm dev` also applies pending migrations at startup). The plugin creates its own tables and writes nothing to existing accounts, roles or assignments.

### Verify the first start

- The Organization tables exist and **System settings → Organization** opens for an administrator with an empty department tree and every existing account under **No department** in Members.
- Existing accounts still sign in with the same roles. Role assignments, permission sets and record scopes are unchanged. Organization grants nothing by itself: administrators grant **View departments and members** or **Manage departments and members** in the role editor.
- A department root is created only by an administrator. Assigning a role to a department and the **My departments** scopes start to matter only after people are added to departments.
- Deleting an account ends its memberships and clears it as a department head in the same transaction. Whether accounts can be deleted at all is still governed by the application's Users configuration.

Report the registration, the applied migrations and the checks above in the upgrade record.
