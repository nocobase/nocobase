# Work through a permission matrix

## Sales and delivery

| Job                 | Page   | Action       | Record boundary                                  |
| ------------------- | ------ | ------------ | ------------------------------------------------ |
| Sales engineer      | Quotes | Edit a draft | Quotes prepared by this engineer                 |
| Regional submitter  | Quotes | Submit       | Eligible draft **and** accessible parent project |
| Delivery specialist | Orders | Deliver      | Assigned orders in the correct state             |

Keep the page grant independent of all three operations. Use [named slots](fluent-registration.md) for submission. In a transaction fetch the quote under its update policy, use its persisted project ID for the scoped project lookup, then update only the eligible draft under the same quote policy. Check the affected count before side effects. A user who can edit an out-of-region draft may still be unable to submit it. Use [Repository routes](repository-routes.md) for simple edits. In a source checkout compare `packages/examples/app-plugin-authorization-example/server/sales-resources.ts` with `database/seed-data/permission-sets.ts` in the same package.

## User management on the settings surface

Trace the installed Users plugin's `pageAccess('settings.users')` through its create and edit children, toolbar and API. The resource `users` binds the singular collection `user`. `actionAccess('users', 'view')` is sensitive and requires explicit selection for automation. Account changes are sensitive, such as `resetPassword`, or high risk, such as `assignRole`, and require their own policies on the target user. A business picker needs its own route, action and minimal output. Never return account administration fields through it.

For a department manager with View, model self as default access, the department as the role scope, an additional region as a sharing rule and protected accounts as an exclusion through a restriction rule. The result is self **or** department **or** region, then restricted to permitted accounts. Configure rules per action. Verify that seeing someone grants no power to reset their password. See [rule prerequisites](optional-capabilities.md).

## Verify through the actual entry points

Run `pnpm nocobase authorization check`. In a source workspace use `--dir packages/examples/app-plugin-authorization-example` to focus on the example. Resolve every file and line diagnostic, including cross-surface routes, missing checks or translations, unregistered actions, mismatched tables, invalid page links and seed selections, unsafe key opt-ins and obsolete registrations.

- Test anonymous requests and a signed-in user with no grant. Expect 401 and 403 respectively, including malformed protected requests before validation.
- Try page-only and action-only grants, direct child URLs and a permission refresh. Verify denied components never load. Match buttons to their endpoints.
- Use an ordinary restricted role. Check list totals, a guessed out-of-range ID, denied fields, relation targets and stale workflow state. Revoke direct and inherited sources independently.
- Exercise a scoped key, Same as me, a system key and an Agent invoked by different users. Check object limits, high-risk actions (a Same as me key takes them, an Agent that follows its person does not) and a disabled extension surface. Inspect both language catalogs.

Run integration tests for dynamic declarations, stored grants and effective access. The static command starts no application and reads no database.
