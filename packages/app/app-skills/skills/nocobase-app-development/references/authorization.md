# Design application permissions

Read the installed `nocobase-app-plugin-authorization` Skill for complete declarations and API contracts. Check `client/plugins.ts`, `server/plugins.ts`, `server/config/authorization.ts` and database migrations. Keep application-owned features in the App.

## 1. Map responsibilities

List each job, module page, independent operation, endpoint, allowed rows, fields, relations and assignment administrator. Distinguish a model change from configuring existing rights. Use `pageAccess(pageId)` for human browser entry and `actionAccess(resourceId, action)` for operations. Share stable constants from `@nocobase/authorization/core` in `shared/access.ts`. Choose surface, data binding and `risk` independently.

## 2. Protect browser entry

Use one page check per module with `defineAppRoutes` or `defineSystemSettingsRoutes`. Leave navigation groups free of `authz`. The first protected page needs an explicit check or it falls back to `'unrestricted'` with a warning. Reserve that value for privileged diagnostics. Use `'skip'` for all-member pages, public `optional` or `guest` pages and the default on `definePersonalSettingsRoutes`. Details inherit. A child with `authz: actionAccess('orders', 'edit')` also requires the parent. An array is OR at that level. Use `useCan` for buttons, hide pending or failed checks, and ask the server about each row. See [page authorization](frontend/references/page.md#4-authz-page-authorization).

## 3. Register the catalog

In provider boot resolve `authorizationToken` from `@nocobase/app-plugin-authorization/server`. With `label` returning localized `{ key, ns }` descriptors, register the resource once.

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  collection: 'orders',
  usedOn: ['sales.orders'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'] },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

Default `surface` is `'app'`. Use `'settings'` for administration. Use `view/create/edit/delete` for lists, specific camelCase verbs for domain actions and `read/manage` for configuration. Omit table bindings for a switch. For multiple tables use `collections: { order: 'orders', customer: 'customers' }` and per-action `scopes` with `slot`, `on` and any field and relation limits. A create operation may need a read slot for the selected customer. The new row itself needs no range picker.

## 4. Enforce each entry point

Keep business, settings and portal HTTP paths, schemas and resource IDs separate. Share internal services. Verify public protocols explicitly. Isolate `/api/me/*` data by authenticated user ID. For protected [server routes](server-routes.md#authorization-when-identity-is-not-enough), authenticate and call `authz.guard(check)` before `describeRoute` and `apiValidator`. Never guard an API with a page. Use `ctx.require(check)` for switches. With `ctx = c.var.authz`, bind `const policy = await ctx.policy(check)` to `db.repository('orders').withPolicy(policy)`, including counts, detail and writes. Apply each result of `ctx.policies(check)` by slot on transaction repositories. Map generated CRUD via `authz.database.authorizeRepository`. Jobs acting on a user's behalf must resolve `authz.for(identity)` and enforce the same policies.

## 5. Configure records

After granting the action, effective rows are `(default access ∪ role selections ∪ sharing) ∩ restrictions ∩ key limits`. Verify installed rule plugins first. A wide default cannot be narrowed by a smaller role selection. Use `allRecords`, `recordsIOwn`, `recordsICreated` or `customFilter` only where supported. Register reusable scopes through `authz.recordAccess.define(defineRecordAccess(...))`. Mark principal-based scopes `.personal()` so personless keys gain no rows from them.

### Seed parameterized Custom Filter scopes

For a fresh installation persist a `definePermissionSet` definition with independent `.grant(pageAccess('sales.orders'))` and `.grant(actionAccess('orders', 'view'), { scope: 'recordsIOwn' })` calls. For a parameterized scope pass the filter node from `.root`. The wrapper itself is not a valid filter parameter.

```ts
import { actionAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});
const regionalReader = definePermissionSet('north-reader')
  .title('Northern region reader')
  .grant(actionAccess('orders', 'view'), { scope: north })
  .build();
```

This set grants only the action. Confirm the collection has a `region` field and the action allows `customFilter`. Preserve parameters across a role rename. Use revision-aware services for existing installations.

## 6. Constrain automation

Opt explicitly into `auth.required({ scopedKeys: true })` only on eligible routes. `risk: 'sensitive'` keeps an action out of select-all and templates, and `risk: 'high'` also asks for a confirmation and keeps it from Agents that follow their person; either still works for a key or Agent ticked for it and for a Same as me key, so accept scoped credentials on its route. Only page access (`page:*`) uses `humanOnly`. Require a sign-in session only for browser protocol steps and a person's own account settings. Scope `objectSources` pickers and counts as the issuer. Set `objectSlot` for multi-table record limits. An Agent uses the invoking user’s rows and the intersection of caller, optional key and Agent actions. Keep settings off by default. Reserve `agentDefault` for suitable business actions.

## 7. Integrate a portal when installed

Use the extension's `definePortalRoutes`, `portalAccess(id)` outer grant and `portalSurface(id)` on resources. Use `usePortalApi()` for requests. Check availability in navigation, direct URLs, dispatch and action checks, including a disabled portal. Use qualified page IDs in seeds and `usedOn`.

## 8. Trace User management

`pageAccess('settings.users')` opens the module. `actionAccess('users', 'view')` is a sensitive read on collection `user`. Creating an account is a separate sensitive action and assigning roles a high-risk one. Test a manager who can view their department plus shared users but cannot edit protected accounts. Keep business user selectors on separate minimal APIs.

## 9. Extend administration

Use `authz.subjects.add` for [organization memberships](organization.md), `authz.surfaces.register` with `beforeAuthorize` for container gates and `authz.permissionSets.protect` for code-owned invariants. Register extension tabs and inspection pickers through `authorizationSettingsToken`.

### Configure the three-tab role editor

Check Page access, Business operations and System settings as an ordinary administrator. Use short verbs such as View and Dispatch, with a description of the records or side effects. Provide English and Chinese labels in the owning namespace. Distinguish the resource ID (`tms.waybills`), the migration's collection name (`tmsWaybills`) and the policy slot (`waybill`). Check the selectors for related tables on Create. The installed authorization Skill covers a waybill in `references/client-development.md`.

The server catalog supplies translated titles, descriptions, scopes and `usedOn` links for the role and credential editors. `linkPage: false` groups a card without requiring the page; `autoOpen: true` opens the settings page along with any of the card's actions a role is given. Keep `pageTitles` and `pageCatalog` for navigation customization. Preserve unrelated grants, unknown values and unsaved drafts.

## 10. Verify and explain

Run `pnpm nocobase authorization check`, then test no grant, page-only, action-only, restricted records and guessed IDs, forbidden fields and relation writes, scoped keys and Agents. Check removal of inherited and direct access independently. Confirm English and Chinese labels and explain which rights were actually configured. Static checks cannot prove effective grants or dynamically constructed routes.

## Map refusals to standard errors

Keep permission failures separate from business state refusals. Let `lifecycleErrorFields()` map lifecycle errors instead of assigning HTTP statuses yourself: a stale expected version (`CONFLICT`) becomes `ABORTED` / HTTP 409, while an invalid state (`INVALID_STATE`) or a `GUARD_REJECTED` whose blockers are all preconditions becomes `FAILED_PRECONDITION` / HTTP 400. The [lifecycle route example](lifecycle.md#4-the-record-routes) shows `runtime.fire()` with an expected version and the shared error conversion. For a duplicate create, declare a unique constraint for the business key (`collection.unique('code')` in the table's migration; checking first and then inserting alone lets two requests race), catch `isUniqueConstraintViolation` around the write, and throw the standard `ApiError` with status `ALREADY_EXISTS`, which the shared API error handler maps to HTTP 409. Catch it outside the transaction: the failed write has already rolled back, so nothing is stored. Without the catch, the driver's error becomes an opaque 500.

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  isUniqueConstraintViolation,
  type DatabaseManager,
  type RepositoryPolicy,
} from '@nocobase/db';
import { LifecycleError, lifecycleErrorFields } from '@nocobase/lifecycle';

/** A lifecycle refusal as the standard error body; anything else is returned as it is. */
export function toLifecycleApiError(
  error: unknown,
  inputField?: string,
): unknown {
  if (!(error instanceof LifecycleError)) return error;
  const fields = lifecycleErrorFields(error, inputField ? { inputField } : {});
  return fields ? new ApiError({ ...fields, domain: 'tms' }) : error;
}

export async function createCarrier(
  database: DatabaseManager,
  policy: RepositoryPolicy,
  input: { code: string; name: string },
): Promise<string> {
  try {
    const created = await database.transaction((connection) =>
      connection
        .repository('tmsCarriers')
        .withPolicy(policy)
        .createOne({ values: input }),
    );
    return String(created.record.id);
  } catch (error) {
    if (!isUniqueConstraintViolation(error)) throw error;
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'CARRIER_CODE_TAKEN',
      domain: 'tms',
      message: 'A carrier with this code already exists.',
      cause: error,
    });
  }
}
```

Wire lifecycle route errors through `apiErrorHandler(toLifecycleApiError(error, 'input'), context)` as in the linked route example, and let `ApiError` use the same handler. Do not replace either mapping with a hand-written response. Clients branch on `error.reason`.

## Visible and manageable assignments

Default to named users selected through User management → Assign roles. Do not infer that all signed-in users should inherit a new business role. In particular, never seed a business permission set onto `authenticated:*`, add business grants to the platform member role, or reapply assignments at startup to make a feature accessible. A role editor lists that role's grants; unchecked actions are not denials of grants inherited from other sources. Inspect effective assignments before interpreting a permission test.

### Assign an existing user through User management

Use User management for real employee accounts and for exercising the assignment flow in a running test application. Its direct Permission Set scope is `app`. `GET /api/users/:userId` reads the managed profile and scope values, and `PUT /api/users/:userId/roleScopes/app` replaces the direct scope with `{ "value": ["sales-engineer"] }`. Read the current roles first and retain the other direct roles that should remain. The read needs `users/view` and the write needs `users/assignRole` on the target account. For one atomic profile and role change, send `PATCH /api/users/:userId` with the profile fields and `roleScopes: { app: [...] }` using a caller who has both permissions.

Use the installed Users client's public methods with the signed-in administrator's application API client. Supply the selected user's actual ID and the permission set key, such as `sales-engineer`.

```ts
import { createUuid, type ApiClient } from '@nocobase/app-client';
import { UsersClient } from '@nocobase/app-plugin-users/client/user-client';

async function assignSalesEngineer(api: ApiClient, userId: string) {
  const users = new UsersClient(api);
  const profile = await users.get(userId);
  const current = profile.roleScopes.app;
  const direct = typeof current === 'string' ? [current] : (current ?? []);
  const roles = [...new Set([...direct, 'sales-engineer'])];

  await users.replaceRoleScope(
    userId,
    'app',
    roles,
    `${Date.now()}.${createUuid()}`,
  );
  return (await users.get(userId)).roleScopes.app;
}
```

The fourth argument is the `Idempotency-Key`. In a form, use the template's `useSubmission` to reuse it with the same input on retry. The result of the second GET and User management both show the saved roles. Sign in separately as the assigned user to verify the effective grants. Other scopes and inherited assignments are independent of the direct `app` scope.

### Provision opt-in demo accounts

Keep fictional users, their roles and representative records together in opt-in sample data. Use `defineSeed({ name, sample: true, run })` for sample rows. Accounts and role assignments go through the Users service, so register them on `sampleDataToken` from a service provider's `boot()`; the hook runs once the application is ready, after the normal seeds created the permission sets, so the role ids it assigns already exist. `create()` takes `name`, `email`, `password` and optionally `username`, and `roleScopes: { app: [<permission set id>] }` assigns the direct roles in the same call:

```ts
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { sampleDataToken } from '@nocobase/app-server/sample-data';

container.resolve(sampleDataToken).register({
  name: 'sales/demo',
  packageName: metadata.name,
  async run() {
    const users = container.resolve(userManagementServiceToken);
    const alice = await users.create({
      name: 'Alice Chen',
      username: 'alice',
      email: 'alice@example.com',
      password: 'demo12345',
      roleScopes: { app: ['sales-engineer'] },
    });
    // Use alice.id for the records that belong to her.
  },
});
```

Start with `APP_SAMPLE_DATA=true pnpm dev` to build outstanding registrations on new or existing development databases. After `pnpm nocobase db reset --force`, start the app with sample data enabled or run `pnpm nocobase db sample` to build the service registrations. Normal seeds prepare real permission sets and their grants. Use User management for ongoing real assignments. See [sample seeds](migrations.md#sample-data-and-demo-systems) and the installed `nocobase-app-plugin-users` Skill.

A global default is supported only when the user explicitly requests it and the application delivers an authorized administration control to inspect its recipient population, change the default role and revoke that assignment. User access details must distinguish direct roles from inherited roles and link to the source. If those controls are unavailable, explain the limitation and use explicit user assignments instead. Never invent a configuration flag, seed-only setting or undocumented SQL instruction as the administrator's normal adjustment interface.

Retain and run `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` from the template. The test starts the real application on an isolated database, including registered migrations/seeds, and checks actual global assignments and member grants rather than searching source literals. When adding a genuinely requested global default, extend the expected baseline narrowly only after delivering the management UI and testing its visibility, update, revocation and authorization. Record that deliberate exception with the feature's tests; never delete or skip the guard. This test covers initialized state, not every later administrative write or custom subject resolver; also test effective access and direct API denials with ordinary identities.
