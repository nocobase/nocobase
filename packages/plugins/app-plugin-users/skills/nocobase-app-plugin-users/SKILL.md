---
name: nocobase-app-plugin-users
description: Integrate the Users plugin into a NocoBase App, use or customize its User management pages under System settings (eject a page or API route to add a field such as a phone to users), configure their permissions, add an application-owned role scope through the public Server contracts, or let people choose a set of users (approvers, recipients) with the user scope picker and resolution service, including registering a new way to choose people such as by department.
metadata:
  short-description: Integrate reusable user administration
---

# User Management App Plugin

Use this Skill when an application needs user management, or when another
plugin needs to expose application-specific roles in user management. Do
not use it to modify the Users plugin source or to replace Authentication's
user, account, or Session storage.

## Public surfaces

- Client registration factory and `UsersClientOptions`: `@nocobase/app-plugin-users/client`. It contributes the User management pages under System settings and the public invitation page at `/invite/:token`.
- Route ids of the User management pages, from `@nocobase/app-plugin-users/client`: `USERS_ROUTE_ID` (the list at `/settings/users`), `USER_CREATE_ROUTE_ID` (the New user dialog at `/settings/users/create`) and `USER_EDIT_ROUTE_ID` (the Edit user drawer at `/settings/users/:userId/edit`).
- What the pages are built from, from `@nocobase/app-plugin-users/client`, each with a doc comment: the list's `useUsersList<TUser>()`, `UsersTable`, `UserSearch`, `UserStatusFilter`, `UserRoleFilter`, `NewUserButton`, `UsersReturnLink`, `UserName`, `UserStatus`, `UserActions`, `UserCard` and `UserCardField`; the form's `useUserForm<TUser, TExtra>({ extraFields, validate })`, `UserFormFrame`, `UserFormTextField`, `UserFormRoleFields` and `RoleSelection`; `UserForm`, the default New user and Edit user page; `useUserPermission` and `USERS_NAMESPACE`.
- What the API routes are built from: `@nocobase/app-plugin-users/server/route-kit`, with the guards `requireSignIn(container)`, `requireUserPermission(action, target?)` and `authorizeUserUpdate()`, `describeUserAudit()`, `actorOf()`, `submitUserChange()` (pass `{ transaction: true }` to get the transaction connection in its callback), `logUserSecurityEvent()`, `handleUsersApiError`, and the request and response schemas (`ListUsersQuery`, `CreateUserInput`, `UpdateUserInput`, `ManagedUserSchema`, `UserParams`, ...), all Zod objects to `.extend()`.
- Typed API client: `UsersClient` and its types from `@nocobase/app-plugin-users/client` (also `@nocobase/app-plugin-users/client/user-client`).
- Server contracts: `userManagementServiceToken`, `userRoleScopeRegistryToken`, `UserRoleScope`, and related types from `@nocobase/app-plugin-users/server/tokens`.
- Accounts from server code, such as demo accounts in sample data: `container.resolve(userManagementServiceToken).create({ name, email, password, username?, roleScopes? })` returns the managed user with its `id`. `roleScopes: { app: ['<permission set id>'] }` assigns the direct roles in the same call, and the permission sets must already exist. Register the work on `sampleDataToken` from `@nocobase/app-server/sample-data`: a seed's restricted database context cannot reach the service.
- HTTP API: `GET /api/users` (`page`, `pageSize`, `q`, `status`, `roleScope`, `role`, `sort=name`, `order=asc|desc`; answers `{ data, meta: { page, pageSize, total } }`), `GET /api/users/options`, `GET /api/users/:userId` (latest managed profile and role scopes, requires `user/read`, 404 for absent accounts), `POST /api/users`, `PATCH /api/users/:userId`, `DELETE /api/users/:userId?confirm=true`, `POST /api/users/:userId/disable|enable|resetPassword|revokeSessions`, and `PUT /api/users/:userId/roleScopes/:scope`. The running application documents each one, with request and response schemas, at `/api/swagger/docs` (JSON at `/api/swagger`) under the `Users` tag. Failures use the standard error body; branch on `error.reason`, such as `USER_NOT_FOUND`, `SELF_DELETE_NOT_ALLOWED`, `LAST_ASSIGNMENT` or `USER_EMAIL_CONFLICT`.

`UsersClient.update(userId, { name?, username?, email?, roleScopes? })` supports one atomic editor Save. Profile fields require `update`; submitted `roleScopes` additionally require `assign-role`. A roles-only payload requires `assign-role` without `update`. The service validates scope values, runs each applicable target-account guard, and commits profile changes and all submitted scope replacements in the caller-owned transaction, notifying permission clients only after commit. Omitted scopes are preserved. Keep the existing per-scope PUT for callers needing only one scope. Do not implement a combined Save as sequential profile and role requests: a later failure would leave a partially saved account.

Every HTTP route requires Authentication and Authorization. Routes check the `user` record type with the applicable action from `read`, `create`, `update`, `disable`, `enable`, `assign-role`, `reset-password`, `revoke-sessions` or `delete`. Account creation checks both `create` and `assign-role`. `delete` is permitted only while an application role scope can clean a deleted user up.

## Register the plugin

1. Register Authentication, Authorization, and then Users in the App's Client
   and Server plugin arrays. The Client factory takes no placement options:
   `users()`.
2. Grant only the `user` actions those roles need, on `{ type: 'user', id: '*' }` because `user` is a record type. The plugin creates no roles and grants no access by itself.
3. User management is ready once the plugin is registered: `users()` adds it to the Accounts and permissions category of System settings at `/settings/users`, with its page access (`read` on `user`, and `create` for the New user dialog). Do not declare another `/settings/users` route in the App; a duplicate path is a conflict.

The invitation page reports results through `useToaster()` from `@nocobase/app-client`, so the App needs the `@nocobase/app-client` that exports it and registers a toaster service, as the templates do: `client/lib/toaster.ts` from the template, and `this.app.container.instance(toasterToken, createToaster())` in the `register()` of `client/service-provider.ts`, with the `Toaster` component mounted in `client/react-providers.ts`. Without the registration nothing throws, but its toasts are only logged to the browser console.

The default `app` permission-set scope is supplied by Users whenever the Authorization plugin's `authorizationToken` is available. Do not copy a user-roles Provider into an application. Set `users.permissionSets: false` to replace the default with an application-owned scope.

## Customize the User management pages

Pick the first that does the job:

1. **Wording only**: override the plugin's translations in the application's locale files (`overrides['@nocobase/app-plugin-users']`); no page changes.
2. **Add or change what a page or an endpoint shows or accepts**, such as a field on users: eject the units involved and edit the copies. Everything you do not eject stays the plugin's and follows its upgrades.
3. **A page that is a different page**, not the plugin's with additions: write it yourself on `UsersClient` and the building blocks above and register it with a hand-written `routeComponentOverrides` entry, as section 10 of the `nocobase-app-development` Skill's `references/frontend/references/page.md` describes. A replaced list keeps linking to `create` and `:userId/edit` and renders `<Outlet context={{ reload }} />` (`UserFormOutletContext`) where the dialog and drawer mount.

### Ejectable units

`pnpm nocobase plugin eject users --list` prints them; `pnpm nocobase plugin eject @nocobase/app-plugin-users <unit...>` copies each unit's file into the application and registers it. The copy is the plugin's file with a header line, so it starts out behaving exactly like the plugin's.

| Unit                                                                                                                                                               | Side   | File                                                                                                       | What it is                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `settingsUsers`                                                                                                                                                    | client | `client/pages/users/users.tsx`                                                                             | The Users list: its table, phone-width cards and filters                                  |
| `settingsUserCreate`, `settingsUserEdit`                                                                                                                           | client | `client/pages/users/user-form.tsx`                                                                         | The New user dialog and the Edit user drawer (one file; eject both)                       |
| `usersListUsers`, `usersGetUser`, `usersCreateUser`, `usersUpdateUser`                                                                                             | server | `server/routes/users/{list,get,create,update}.ts`                                                          | `GET /api/users`, `GET /api/users/:userId`, `POST /api/users`, `PATCH /api/users/:userId` |
| `usersListUserOptions`, `usersDeleteUser`, `usersDisableUser`, `usersEnableUser`, `usersReplaceUserRoleScope`, `usersResetUserPassword`, `usersRevokeUserSessions` | server | `server/routes/users/{options,delete,disable,enable,replace-role-scope,reset-password,revoke-sessions}.ts` | The other user endpoints, one file each                                                   |

A client copy lands in `client/overrides/@nocobase/app-plugin-users/pages/users/`, a server copy in `server/overrides/@nocobase/app-plugin-users/routes/users/`; the command regenerates `client/overrides/index.ts` and `server/overrides/index.ts`. The invitation pages, the user scope picker and the scope endpoints are not ejectable.

### Add a field to user management

[Add a field](references/add-a-field.md) is the complete worked example (a `phone` column and form field), with every file's code. In short:

1. Store the field in an application-owned table keyed by the user's id, created by an application migration with its `describeMigration()` test; never alter Authentication's `user` table or a plugin's migrations.
2. Eject: `pnpm nocobase plugin eject @nocobase/app-plugin-users settingsUsers settingsUserCreate settingsUserEdit usersListUsers usersGetUser usersCreateUser usersUpdateUser`.
3. Put the field's Zod schemas and its read and write functions in one application module, such as `server/providers/user-profiles.ts`, taking a `DatabaseConnection`.
4. In the four route copies, `.extend()` the input and response schemas, return the field from all four, and in create and update write it inside `submitUserChange(container, context, body, (users, transaction) => ..., { transaction: true })` with that `transaction`, passing the whole body to `submitUserChange` and to `authorizeUserUpdate`.
5. In `users.tsx`, widen `User`, add a column and, inside `UserCard`, a `UserCardField` rendered only when the user has a value; in `user-form.tsx`, pass `extraFields` (and `validate`) to `useUserForm` and render a `UserFormTextField` for it.
6. Translate the added labels with `t('<group>.<key>', { ns: APP_NS })` (`APP_NS` from `@nocobase/i18n/client`) and add the keys to every application locale file.
7. Test what you added: the migration, the field through the four endpoints in the started application (an unknown field still `400`; `403` for a user who may only read users, refused by the route's guard, which admits `update` or `assign-role`, and for one who may only assign roles, refused by `authorizeUserUpdate()`, which needs `update` for the field), and the two pages with the real locale files (`renderWithApp`'s `application` option). The template's own tests already check that every override answers an anonymous request `401` and that the copies and registrations agree.
8. Run the scoped checks the reference lists (lint and format of the changed files, typecheck, your tests plus the template tests that load every copy or start without plugins, `pnpm nocobase plugin eject --check` and `--status`, the build), then look at `/settings/users` in `pnpm dev`.

### Do not

- Declare another `/settings/users` page route or another `/api/users...` route: both fail start as duplicates. Take the plugin's over with `nocobase plugin eject`.
- Rewrite responses or requests in middleware, or wrap the plugin's routes, to add a field.
- Save an added field in a second request after the user is saved, or outside the transaction `submitUserChange(..., { transaction: true })` gives: a failure would leave a half-saved user.
- Edit `node_modules`, the generated `client/overrides/index.ts` or `server/overrides/index.ts`, or the header line of a copy; copy plugin files by hand.
- Remove or reorder the guards of an ejected route (`requireSignIn`, `requireUserPermission`, `describeUserAudit`, the validators), or loosen its schemas. An overridden endpoint keeps its method, path and contract and only adds to what it accepts and returns.

### Known limits

- `useUsersList()` builds `GET /api/users` from its own parameters only (search, status, role, paging and sort), so a filter the application adds in its list copy cannot reach the request, and the server sorts by `name` only: give an added column `enableSorting: false`.
- A server error on an added form field shows at form level; check the field in `useUserForm`'s `validate` so it is marked on the field.
- An anonymous request to a path under `/api/users/` that no route answers is `404`, not `401`; existing endpoints answer `401`.

## Choose people with a user scope

Use a user scope whenever a feature lets someone configure who is involved, such as the approvers of a step, the recipients of a notice or the members a task is shared with. Do not build another user picker or resolve roles yourself: store the scope and resolve it through Users, so every way of choosing people, including ones other plugins add, works everywhere.

A scope is an ordered JSON array, `[{ type, params }]`. Store it as it is, in a JSON field of the caller's own record. Built-in types: `users` with `{ userIds: string[] }`, and `role` with `{ scope: string, roles: string[], multiple?: boolean }`, where `scope` is a role scope key such as `app`. A role condition names one role unless `multiple` is `true`; with it, several roles resolve in the order they are listed. Settings saved before `multiple` existed may hold several roles without the flag: they keep naming all of them, and the picker opens them with Multiple roles on. Only an explicit `multiple: false` with several roles is refused (`INVALID_USER_SCOPE_PARAMS` on `params.roles`), and the picker shows such saved settings as invalid, so its preview and run-time resolution never disagree. A saved `{ scope, roles: ['x'] }` is a single-role condition.

### In a configuration page

```tsx
import {
  UserScopePicker,
  type UserScopeCondition,
} from '@nocobase/app-plugin-users/client';

const [approvers, setApprovers] = useState<UserScopeCondition[]>(saved ?? []);
<UserScopePicker value={approvers} onChange={setApprovers} />;
```

The picker adds, reorders and removes conditions, offers every registered type in its Add condition menu, searches specific users by name page by page, and its Preview asks the server whom the scope names. A preview belongs to the configuration it was made for, so it disappears when the caller passes another `value`. A condition the server refuses, such as one naming a deleted role, is marked in place; a saved user who is disabled or removed shows as unavailable. It works at phone width without changes. Pass `preview={false}` to hide Preview, `disabled` while saving, `previewSubjectId` to preview conditions relative to a person for someone other than the signed-in user, and `previewUnavailable` with a reason to keep Preview off while that person is not known yet, rather than leaving `previewSubjectId` out and previewing for the signed-in user. Once there are two conditions the picker says that anyone matching any of them is included, each person once. The person configuring needs `read` on `{ type: 'user', id: '*' }`, which the picker's requests check; previewing for someone else also needs `update` on that user.

### At run time, on the server

```ts
import {
  userScopeServiceToken,
  UserScopeError,
} from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction });
```

The result is the enabled people the scope names, without duplicates, in the order each first appears: the first condition's people in its order, then the people only the second one adds, and so on. Disabled accounts and service accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`) or a reference that no longer exists (`USER_SCOPE_REFERENCE_NOT_FOUND`) throws `UserScopeError` with `code`, the condition's `index` and `field`; report it to whoever maintains the configuration instead of treating it as nobody. Pass `subjectId`, the person the work is for (such as whoever starts the approval), whenever there is one: types relative to a person, such as "leaders up N levels from my department", read it and throw `USER_SCOPE_SUBJECT_REQUIRED` without it. The service checks no permission: the caller decides who may start the work that resolves it. `POST /api/users/scopes/resolve` (`{ conditions, previewSize?, subjectId? }`, the signed-in user being the default subject) answers the same for a client, and `GET /api/users/scopes/candidates` and `GET /api/users/scopes/types` serve the picker; all three require `read` on `user` and declare the CLI business action `user/read`. Naming a `subjectId` other than the signed-in user also requires `update` on that user (`403` otherwise), because a type relative to a person can reveal what it knows about them, such as whom they report to. The command line offers the three commands to a caller holding `user/read`, which the application's agents gate grants (`agentsToken.gate.set`); the templates' `server/providers/cli-action-gate.ts` maps it to Users · View.

### Register a new way to choose people

The plugin that owns the data registers the type on both sides with the same `key`; Users never learns about departments or reporting lines. On the server, in a provider's `boot()`, keeping the returned function to call in `shutdown()`:

```ts
this.release = this.app.container.resolve(userScopeServiceToken).register({
  key: 'department',
  title: 'Department members',
  titleI18nKey: 'userScope.department',
  titleI18nNs: '@acme/app-plugin-departments',
  // One department, or several with `multiple: true`, like the built-in role condition.
  params: z
    .strictObject({
      departmentIds: z.array(z.string()).min(1),
      multiple: z.boolean().optional(),
    })
    .refine((p) => p.multiple === true || p.departmentIds.length === 1, {
      path: ['departmentIds'],
      message: 'Choose one department, or set `multiple` to choose several.',
    }),
  async resolve({ departmentIds }, { connection }) {
    const missing = await findMissingDepartments(departmentIds, connection);
    if (missing.length)
      throw new UserScopeError(
        'USER_SCOPE_REFERENCE_NOT_FOUND',
        `Department ${missing[0]} no longer exists.`,
        { field: 'params.departmentIds' },
      );
    return memberIds(departmentIds, connection);
  },
});
```

Read through the `connection` given; a type relative to a person reads `subjectId` from the same context and throws `UserScopeError('USER_SCOPE_SUBJECT_REQUIRED', …)` when it is absent. Answer ids in an order that means something for the type; disabled accounts may be included, since the service removes them. A key is stored in configurations, so never rename it. On the client, in a client service provider's `boot()`:

```ts
this.app.container.resolve(userScopeTypesToken).add({
  key: 'department',
  title: 'Department members',
  titleI18nKey: 'userScope.department',
  titleI18nNs: '@acme/app-plugin-departments',
  defaultParams: () => ({ departmentIds: [] }),
  // The same rule as the server's schema, so the picker never previews what the server would refuse.
  validate: (params): params is DepartmentParams => {
    const value = params as Partial<DepartmentParams> | undefined;
    return (
      isStringArray(value?.departmentIds) &&
      (value.multiple === true || value.departmentIds.length <= 1)
    );
  },
  isComplete: (params) => params.departmentIds.length > 0,
  Editor: DepartmentEditor,
});
```

`Editor` receives `UserScopeParamsEditorProps`: `value`, `onChange(params)`, `disabled`, `label` (the condition's accessible name, to use in the editor's own `aria-label`), and `error` with `errorId` while the condition cannot resolve: the picker shows the message below the editor, so mark the fields with `aria-invalid` and `aria-describedby={errorId}` rather than repeating it. It must fit a 390 px wide condition card. Always provide `validate`: saved configurations outlive code changes, and parameters it rejects are shown as invalid with Reset and Remove instead of reaching `isComplete` or the editor (an editor that still throws is caught the same way). Preview marks a condition `isComplete` rejects and asks the server nothing, as the server refuses the whole scope when it is used, and a preview is shown only beside the exact configuration it was made for. For a type that chooses records, such as departments, offer one or several the way the role condition does: render `UserScopeChoiceField` in the editor with the translated `options`, `value={params.departmentIds}`, `multiple={params.multiple === true}`, your own `searchLabel`, `placeholder`, `emptyText`, `multipleLabel` and `missingLabel`, and `onChange={(departmentIds, multiple) => onChange({ departmentIds, ...(multiple ? { multiple: true } : {}) })}`. A picker with `alwaysMultiple` renders this field as a multi-select without the switch and calls its change handler with `multiple: true`. Otherwise it shows a searchable single choice, or chips once its switch is on, keeps only the first value when the switch is turned off, and marks a saved value missing from `options`. `SpecificUsersEditor` and `RoleEditor` are exported for a page that wants the built-in editors elsewhere. A condition whose type is registered on neither side stays in the scope, shown as unavailable in the picker and refused by the server.

## Add an application role scope

Resolve `userRoleScopeRegistryToken` in an application or business plugin
ServiceProvider and register one `UserRoleScope` during `boot()`. The scope owns
its available options, current assignment lookup, role filtering, atomic
replacement, and any disable guard. Unregister it during `shutdown()`.

Use the `DatabaseConnection` passed to each scope method. This is the
caller-owned transaction used to keep account creation or state changes atomic
with role assignments. Do not open an unrelated transaction and do not write
Authentication's internal tables.

Guard who may act on whom with `assertCanAdminister(userId, actorId, action, connection)`: the management API calls it for `update`, `disable`, `enable`, `reset-password`, `revoke-sessions` and `assign-role` with the authenticated actor, in the action's transaction and before anything changes, after authorization of the action itself has passed. Throw a `UserRoleScopeError` to refuse, for example when someone who is not an application owner resets an owner's password; the route answers `FAILED_PRECONDITION` with the scope's reason. Service callers that pass no `actorId` are the application's own server-side work and are not asked. Deletion has its own `assertCanDelete(userId, actorId, connection)`.

For a required single-role scope, set `selection: 'single'` and
`requiredOnCreate: true`. Reject invalid values in the scope and enforce
business invariants such as the last-administrator rule on the server.

Set `assignable: false` or `removable: false` on an option when user management
must show a protected assignment but must not add or revoke it. Enforce the
same rule in `replace()` because these flags only control the Client. Set
`hasAuthenticatedDefaultAccess: true` when the scope lists direct assignments
but all signed-in users also inherit separately configured default access, so a
user management page can explain that distinction instead of treating the
default as a role.
Use `labelI18nKey` with `labelI18nNs` on a scope or option when its owner has
registered Client locale resources; keep `label` as the readable fallback.
Implement optional `getMany()` when assignments can be read as a batch. Users
uses it for list pages and falls back to `get()` for existing scopes.

## Invite users

Holders of `invite` on `user` can create invitations through `POST /api/users/invitations` or `UsersClient`; choosing roles also requires `assign-role`. Results include a shareable link even when email succeeds. A queued invitation closed or rotated by another request returns `emailSent=false` without a link, while the other recipients still complete. Original inviters can renew with `sendEmail=false`, which invalidates the old link. Plugin-specific invitations must use their domain endpoint, which rechecks its own grants. Other managers may resend email but receive no link. Tokens last seven days; only hashes are stored. Each invitation has one email language: `locale` when given (it must be an application language, otherwise `INVALID_INVITATION`), else the caller's interface language when offered, else the application default. It is stored on the invitation, reused by resends and returned by the lookup; the accept page opens in it, and accepting stores the page's language as the new account's `i18n.locale`. Plugin domains that invite through `UserManagementService.invite` pass `locale` and the caller's request locale as `inviterLocale`.

New accounts register directly from the invitation link with a name and password; acceptance leaves `emailVerified=false`. Email delivery is optional: authorized original inviters can privately forward the link when the email channel is absent or fails. Links use `app.publicOrigin` when configured, otherwise the invitation request origin. Existing accounts must sign in with the invited email. Acceptance consumes only the supplied invitation and applies only its grants; handlers run in its transaction and roll back account creation on failure.

## Ownership

- Authentication owns user identity, credentials, account state, password
  hashing, and Sessions.
- Authorization owns Permission Sets, grants, and assignments.
- Users owns the management API, the User management pages, the invitation
  page, orchestration transaction, `user` authorization handler,
  role-scope registry, and the user scope service, picker and type registries.
- A plugin that owns organizational data, such as departments or a reporting
  line, owns the user scope types built on it, on both server and client.
- The App or business plugin owns role definitions, role grants, assignments,
  its ejected copies and any replacement of a User management page, and role-specific invariants.
- The plugin's `skills/` source is authoritative. `.agents/skills/` is a
  synchronized copy and must not be edited.

## Permissions and constraints

- Browser route access is only navigation control. The Server independently
  authenticates and authorizes every request.
- A conditional grant is not accepted as an unrestricted user-management
  grant; use explicit static grants for this resource.
- Disabled users are rejected by Authentication and lose their existing HTTP
  Sessions and Realtime connections.
- Password hashes, Session tokens, reset tokens, and submitted passwords are
  never returned by the service or included in security events.

## Verification

- Anonymous API requests return `401`; authenticated requests without the
  requested `user` action return `403`.
- Creating a user with a required role scope creates both records, while role
  assignment failure rolls back the user.
- Duplicate emails or usernames return a stable `409` conflict. Password reset
  and database Session revocation commit or roll back together.
- Disabling a user invalidates HTTP Sessions and Realtime connections; enabling
  the user requires a new login.
- Role changes become visible after transaction commit and do not alter
  assignments outside the registered scope.
- The target App passes its relevant tests, typecheck, and build. Skill
  synchronization alone proves only that the copy matches this source.

Deletion uses `DELETE /api/users/:userId?confirm=true` and `user/delete` authorization. Obtain an explicit user deletion request before calling it. Application role scopes can guard deletion and clean dependent credentials transactionally. Historical user identities are retained but cannot sign in or appear in management lists.

Invitation emails use `notificationService.sendTransient()` so credentials never enter notification message snapshots or job storage. This performs one bounded attempt without durable retries or deduplication. Failures retain safe status/category diagnostics without raw provider messages. The inviter can generate and privately deliver a new link if delivery fails. Historical notification snapshots are not rewritten.

## Creation defaults and existing applications

Apply an option scope’s `defaultValue` only when creating a new account. An explicit empty array takes precedence; editing uses saved roles and never reapplies defaults. Member is a visible direct role that can be removed. A roleless person retains authenticated account basics but no role-granted business access. Upgrade Authentication, Authorization, and Users together, stop old writers before applying database tasks, and merge the template user pages and translations separately: upgrading plugins does not replace application-owned source. The new Authorization seed preserves existing users before removing Member’s global assignment; never recreate that assignment in application seeds or startup reconciliation.

## Invitation email

Prefer application `mailers`, optionally selected by `users.invitations.mailer`. Selection is explicit mailer, explicit legacy emailChannel, mailers.default, then implicit system-email. The new path needs no Notification installation; legacy sendTransient retains no-record/no-retry behavior. Users stops new invitation work, closes its own sender and waits for sends in parallel; it waits through invitation bookkeeping before the database closes. A timed-out invitation retains its real in-flight slot and is never automatically resent. The outer application shutdown budget remains `APP_SHUTDOWN_TIMEOUT_MS`. Declare mailers with `defineMailersConfig` and explicit `mailerEnvironment` mappings from `@nocobase/app-server/mailers/config`; restart after changing senders. Existing invitation permissions, tokens, share links and manual resend remain unchanged.

## User language preferences

The users Client plugin automatically integrates with `useAppLocale()` through the optional `AppLocalePreferenceContext` from `@nocobase/app-client`. Explicit selections store a JSON string at `i18n.locale` in `userPreferences`. Restore a validated server value before browser cache; if absent or unsupported, use the application default without saving it. Do not migrate unowned legacy browser locales into an account. Anonymous choices remain separate, and identity transitions invalidate old locale operations, including when Authorization remounts providers.

For recipient-language jobs, import `resolveUserLocale` and `userPreferencesServiceToken` from `@nocobase/app-plugin-users/server` and `i18nToken` from `@nocobase/app-server/i18n`. Call `resolveUserLocale(container.resolve(userPreferencesServiceToken), container.resolve(i18nToken), userId)`: a supported string preference wins, then a supported application default, then `en-US`. Load that locale with `ensureLocaleLoaded` before calling `getFixedT(namespace, locale)`. Do not derive durable language from a request session or `Accept-Language`; request negotiation remains session `locale`, header, then default. The package README contains the complete example and cache compatibility notes.
