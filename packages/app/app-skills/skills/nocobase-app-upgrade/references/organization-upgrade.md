# Organization first install

Use this reference when TARGET adds `@nocobase/app-plugin-organization` to the Default template and the application does not register it yet. The template enables it for new applications only. An existing application keeps working without it until its source registers the plugin.

## Register the plugin

1. Search the application for its own department or membership tables, routes and record scopes. If it has them, agree with the user whether to migrate to Organization or keep the application's model. Never run both trees side by side.
2. Add the package and register it once on each side: `pnpm nocobase plugin register @nocobase/app-plugin-organization`. Keep it after Authentication, Authorization and Users in `server/plugins.ts` and after Users in `client/plugins.ts`. Check that neither file imports or calls it twice, including a copy merged from the template.
3. Run `pnpm install`, then `pnpm nocobase db apply` (by default `pnpm dev` also applies pending migrations at startup). The plugin creates its own tables and writes nothing to existing accounts, roles or assignments.

## Verify the first start

- The Organization tables exist and **System settings → Organization** opens for an administrator with an empty department tree and every existing account under **No department** in Members.
- Existing accounts still sign in with the same roles. Role assignments, permission sets and record scopes are unchanged. Organization grants nothing by itself: administrators grant **View departments and members** or **Manage departments and members** in the role editor.
- A department root is created only by an administrator. Assigning a role to a department and the **My departments** scopes start to matter only after people are added to departments.
- Deleting an account ends its memberships and clears it as a department head in the same transaction. Whether accounts can be deleted at all is still governed by the application's Users configuration.

Report the registration, the applied migrations and the checks above in the upgrade record.
