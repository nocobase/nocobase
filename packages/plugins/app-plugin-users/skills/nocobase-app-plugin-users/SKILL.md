---
name: nocobase-app-plugin-users
description: Integrate the Users plugin into a NocoBase App, use, change or replace its User management pages and API routes under System settings, configure their permissions, add an application-owned role scope through the public Server contracts, or let people choose a set of users (approvers, recipients) with the user scope picker and resolution service, including registering a new way to choose people such as by department.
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
- Route ids of the plugin's pages, from `@nocobase/app-plugin-users/client`: `USERS_ROUTE_ID` (the list at `/settings/users`), `USER_CREATE_ROUTE_ID` (the New user dialog at `/settings/users/create`), `USER_EDIT_ROUTE_ID` (the Edit user drawer at `/settings/users/:userId/edit`) and `INVITE_ROUTE_ID` (the public invitation page at `/invite/:token`, which `users({ inviteComponentLoader })` replaces).
- Access checks: `USERS_PAGE` (`pageAccess('settings.users')`) and `USERS_ACTIONS` from `@nocobase/app-plugin-users/client/routes`; `USERS_ACTIONS` also from `@nocobase/app-plugin-users/server/route-kit`.
- What the pages and the API routes are built from, each export with a doc comment: the hooks and components of `@nocobase/app-plugin-users/client`, and the guards, helpers and schemas of `@nocobase/app-plugin-users/server/route-kit`. See [Customize the User management pages](#customize-the-user-management-pages).
- Typed API client: `UsersClient` and its types from `@nocobase/app-plugin-users/client` (also `@nocobase/app-plugin-users/client/user-client`). The account write methods (`create`, `update`, `disable`, `enable`, `replaceRoleScope`, `resetPassword`, `remove`, `revokeSessions`) take an optional trailing `signal?: AbortSignal` after the optional `idempotencyKey`, such as `disable(userId, idempotencyKey?, signal?)`, so a caller can abandon the request. `listScopeCandidates({ ids: [] })` answers an empty page without a request.
- Server contracts: `userManagementServiceToken`, `userRoleScopeRegistryToken`, `setPrimaryDepartmentToken`, `UserRoleScope`, and related types from `@nocobase/app-plugin-users/server/tokens`. `setPrimaryDepartmentToken` resolves `(connection, userIds, departmentId | null) => Promise<void>`, which only trusted directory writers, such as an organization plugin, call with their live transaction; it skips service accounts and deleted accounts.
- Configuration: `defineUsersConfig()` from `@nocobase/app-plugin-users/server/config` declares the `users` section (`initialAdmin`, `permissionSets`, `invitations.mailer`, `invitations.emailChannel`) with the plugin's environment variables, in place of `defineAppConfig`.
- Account events: in your server provider's `boot()`, resolve `userAccountEventsToken` from `@nocobase/app-plugin-users/server` and call `subscribe(listener)`. Call the returned unsubscribe function during shutdown. The listener receives a `UserAccountEvent` after the outermost commit of a disable, enable, or delete through Users. Delivery is best effort within the current application instance. Keep handlers lightweight and reconcile current account state at startup when reliable processing is required.
- Accounts from server code, such as demo accounts in sample data: `container.resolve(userManagementServiceToken).create({ name, email, password, username?, roleScopes? })` returns the managed user with its `id`. `roleScopes: { app: ['<permission set id>'] }` assigns the direct roles in the same call, and the permission sets must already exist. Register the work on `sampleDataToken` from `@nocobase/app-server/sample-data`: a seed's restricted database context cannot reach the service.
- HTTP API: `GET /api/users` (`page`, `pageSize`, `q`, `status`, `roleScope`, `role`, `sort=name|email|createdAt`, `order=asc|desc`; answers `{ data, meta: { page, pageSize, total } }`), `GET /api/users/options` (role scopes, `deletionEnabled` and `passwordPolicy`), `GET /api/users/:userId` (latest managed profile and role scopes, requires `users/view`, 404 for absent accounts), `POST /api/users`, `PATCH /api/users/:userId`, `DELETE /api/users/:userId?confirm=true`, `POST /api/users/:userId/disable|enable|resetPassword|revokeSessions`, and `PUT /api/users/:userId/roleScopes/:scope`. The running application documents each one, with request and response schemas, at `/api/swagger/docs` (JSON at `/api/swagger`) under the `Users` tag, and the package README lists every route with the permission it checks and every error reason with its HTTP and standard status. Failures use the standard error body; branch on `error.reason`, such as `USER_NOT_FOUND`, `SELF_DELETE_NOT_ALLOWED`, `LAST_ASSIGNMENT` or `USER_EMAIL_CONFLICT`. A write takes an `Idempotency-Key` header, required when the application keeps operation receipts, of the form `<13-digit Unix milliseconds>.<UUID v4>`; the `nocobase-app-development` Skill's `references/submission.md` describes it.

`UsersClient.update(userId, { name?, username?, email?, roleScopes? })` supports one atomic editor Save. Profile fields require `edit`; submitted `roleScopes` additionally require `assignRole`. A roles-only payload requires `assignRole` without `edit`. The service validates scope values, runs each applicable target-account guard, and commits profile changes and all submitted scope replacements in the caller-owned transaction, notifying permission clients only after commit. Omitted scopes are preserved. Keep the existing per-scope PUT for callers needing only one scope. Do not implement a combined Save as sequential profile and role requests: a later failure would leave a partially saved account.

To read the directory with a personal or system API key, explicitly grant `{ resource: { type: 'resource', id: 'users' }, actions: [{ action: 'view' }] }` within the issuer's permissions. This sensitive permission exposes email addresses and role memberships. It is excluded from the default selection, quick settings, the read-only template and agent defaults. Verify that `GET /api/users` returns the directory with the grant and 403 without it. Account changes and invitations require a signed-in person, as does resolving a scope for another subject.

Every user management route requires Authentication and Authorization. Routes check the `users` resource with the applicable action from `view`, `invite`, `create`, `edit`, `disable`, `enable`, `assignRole`, `resetPassword`, `revokeSessions` or `delete`. Account creation checks both `create` and `assignRole`. An authorized delete still requires an application role scope with both `assertCanDelete` and `onDelete`. Without one, the route answers `400 FAILED_PRECONDITION` with reason `USER_DELETION_NOT_CONFIGURED`. The preference routes under `/api/users/me/preferences` need no grant but require a signed-in session: `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server` refuses every API key with `403 API_KEY_SESSION_FORBIDDEN`.

## Register the plugin

1. Register Authentication, Authorization, and then Users in the App's Client and Server plugin arrays. The Client factory takes no placement options: `users()`. The package declares `@nocobase/app-plugin-api-keys` as a required peer dependency, so the application must install it.
2. Grant page access and directory actions separately. The plugin creates no roles and grants no access by itself.
   - Use `.grant(USERS_PAGE)` (from `@nocobase/app-plugin-users/client/routes`; on the server write `.grant(pageAccess('settings.users'))` with `pageAccess` from `@nocobase/authorization/core`) to let a person open the settings page.
   - Use `USERS_ACTIONS` from `@nocobase/app-plugin-users/server/route-kit` for `{ type: 'resource', id: 'users' }`. Grant `view` and choose the records each action can reach. For example, `.grant(USERS_ACTIONS.view, { scope: 'allRecords' })` allows the full directory, while `.grant(USERS_ACTIONS.edit, { scope: { type: 'records', ids: [userId] } })` limits edits to one account. The plugin also registers three record-access scopes for the `user` collection: `users.self` (My account), `users.myDepartment` (people with the viewer's primary department; an unassigned viewer matches nobody) and `users.nonProtected` (accounts that are neither protected nor executives). The role and data rule editors offer `users.myDepartment` only once a person has a department and `users.nonProtected` only once a protected person or executive exists.
   - Use `.grant(USERS_ACTIONS.invite)` and `.grant(USERS_ACTIONS.create)` without a record scope. Grant `assignRole` with its own scope for account creation or invitations that specify roles.
3. User management is ready once the plugin is registered: `users()` adds it to the Accounts and permissions category of System settings at `/settings/users`, with `pageAccess('settings.users')` for entry and `actionAccess('users', 'create')` for the New user dialog. Do not declare another `/settings/users` route in the App; a duplicate path is a conflict.

The invitation page reports results through `useToaster()` from `@nocobase/app-client`, so the App needs the `@nocobase/app-client` that exports it and registers a toaster service, as the templates do: `client/lib/toaster.ts` from the template, and `this.app.container.instance(toasterToken, createToaster())` in the `register()` of `client/service-provider.ts`, with the `Toaster` component mounted in `client/react-providers.ts`. Without the registration nothing throws, but its toasts are only logged to the browser console.

The default `app` permission-set scope is supplied by Users whenever the Authorization plugin's `authorizationToken` is available. Do not copy a user-roles Provider into an application. Set `users.permissionSets: false` to replace the default with an application-owned scope; the Default template declares the `users` section with `defineUsersConfig()` in `server/config/users.ts`.

## Customize the User management pages

Pick the first that does the job:

1. **Wording only**: override the plugin's translations in the application's locale files (`overrides['@nocobase/app-plugin-users']`).
2. **The plugin's page or endpoint with changes**, such as a column, a form field or another rule: eject it and edit the copy, as the `nocobase-app-development` Skill's `references/plugin-overrides.md` describes. `pnpm nocobase plugin eject users --list` names every page and endpoint.
3. **A different page**: write it on `UsersClient` and register it with a hand-written `routeComponentOverrides` entry, as section 10 of that Skill's `references/frontend/references/page.md` describes. A replaced list keeps linking to `create` and `:userId/edit` and renders `<Outlet context={{ reload }} />` (`UserFormOutletContext`) where the dialog and drawer mount. The default form exported as `UserForm` is a `React.lazy` component, so render it inside a `<Suspense>` boundary.

What a copy is changed through:

| Copy                                                                         | Change it through                                                                                                                                                                |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The list, `settingsUsers`                                                    | Its `columns` array; `useUsersList<TUser>()` holds loading, filters, paging and sorting, typed by the row the list endpoint returns                                              |
| The form, `settingsUserCreate` and `settingsUserEdit` (one file; eject both) | `useUserForm<TUser, TExtra>({ extraFields, validate })` carries added fields through validation and saving; render each with `UserFormTextField`                                 |
| The invitation page, `invite`                                                | Its layout; `useInvitationPage()` loads the invitation and `InvitationAcceptForm` accepts it                                                                                     |
| An endpoint, such as `usersListUsers` or `usersUpdateUser`                   | The schemas of `@nocobase/app-plugin-users/server/route-kit`, extended with `.extend()`, and `submitUserChange(..., { transaction: true })`, whose callback gets the transaction |

Data an application adds about a user lives in a table of its own keyed by the user's id, created by an application migration; never alter Authentication's `user` table. A page that shows or saves that data needs the endpoints to return and accept it, so eject `usersListUsers`, `usersGetUser`, `usersCreateUser` and `usersUpdateUser` as the change requires, and write the data with the transaction `submitUserChange()` hands over, so it commits or rolls back with the user.

Limits: the list request carries only the plugin's own filters and sorts by name, email or creation time only, so give an added column `enableSorting: false`; pass `options={list.options}` to `UserActions` so it offers Delete when deletion is configured; a server error on an added form field shows at form level unless `validate` catches it first.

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

The picker adds, reorders and removes conditions, offers every registered type in its Add people menu, searches specific users by name page by page, and its Preview asks the server whom the scope names. A preview belongs to the configuration it was made for, so it disappears when the caller passes another `value`. A condition the server refuses, such as one naming a deleted role, is marked in place; a saved user who is disabled or removed shows as unavailable. It works at phone width without changes. Pass `preview={false}` to hide Preview, `disabled` while saving, `previewSubjectId` to preview conditions relative to a person for one known person, and `previewUnavailable` with a reason to keep Preview off. When a condition depends on a person and `previewSubjectId` is not passed, Preview first asks whom to preview for (`previewSubjectLabel` titles the field) and then shows the people found and how, step by step. Once there are two conditions the picker says that everyone listed is included, each person once. The person configuring needs `users/view`, which the picker's requests check; previewing for someone else also needs `edit` on that user.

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

The result is the enabled people the scope names, without duplicates, in the order each first appears: the first condition's people in its order, then the people only the second one adds, and so on. Disabled accounts and service accounts are left out. An unregistered type (`USER_SCOPE_TYPE_NOT_FOUND`), invalid parameters (`INVALID_USER_SCOPE_PARAMS`) or a reference that no longer exists (`USER_SCOPE_REFERENCE_NOT_FOUND`) throws `UserScopeError` with `code`, the condition's `index` and `field`; report it to whoever maintains the configuration instead of treating it as nobody. Pass `subjectId`, the person the work is for (such as whoever starts the approval), whenever there is one: types relative to a person, such as "leaders up N levels from my department", read it and throw `USER_SCOPE_SUBJECT_REQUIRED` without it. The service checks no permission: the caller decides who may start the work that resolves it. `POST /api/users/scopes/resolve` (`{ conditions, previewSize?, subjectId? }`, the signed-in user being the default subject) answers the same for a client, and `GET /api/users/scopes/candidates` and `GET /api/users/scopes/types` serve the picker; all three require `users/view` and declare the CLI business action `users/view`. For another `subjectId`, the server returns `404 USER_NOT_FOUND` for a hidden or missing account and `403` for a visible account outside the caller's `edit` scope. This protects information such as whom that person reports to. The Default template reads `users/view` from the authorization resource catalog. The three commands accept a signed-in user or an explicitly authorized API key. They do not accept run tokens.

Declare context dependencies with `needs(params)` on both the server and client, for example `({ field }) => ({ variables: ['values.' + field] })`. The server's `validate(conditions, { subject: true, variables: true })` checks normalized parameters and returns each condition's needs in order without resolving people. Omitted capabilities default to false. Pass the actual `subjectId` and read-only `variables` to `resolve`. The host validates paths and supplies trusted values. Missing context raises `USER_SCOPE_SUBJECT_REQUIRED` or `USER_SCOPE_VARIABLES_REQUIRED`. The HTTP preview accepts no variables.

Pass `scene={{ subject: false, variables: true, fields }}` to the picker to let editors use field metadata. By default neither capability is available. Set `requires` for fixed requirements and `explicitOnly: true` for types that must appear in the host's `scene.types` allowlist. Editors receive `scene` and should offer only supported options. Unavailable saved conditions remain visible with an error. Conditions needing variables cannot use the generic preview.

For a menu in sections, set `scene.groups`, an ordered list of `{ key, title }` with the keys `subject` (relative to a person), `fixed` and `variables` (read from the record); an empty group is hidden, and choices of a group left out are not offered while saved ones stay editable. `scene.subjectLabel` is what the host calls that person inside a sentence, such as "the applicant"; Users itself only knows a general word.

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

Read through the `connection` given; a type relative to a person reads `subjectId` from the same context and throws `UserScopeError('USER_SCOPE_SUBJECT_REQUIRED', …)` when it is absent. Answer ids in an order that means something for the type; disabled accounts may be included, since the service removes them. A key is stored in configurations, so never rename it. A type that finds people in steps, such as through departments, may answer `{ userIds, trace }` instead of ids: `trace` lists `{ label, note?, userIds? }` with texts `{ text, i18nKey?, i18nNs?, values? }`. `explain(conditions, options)` takes what `resolve` takes and also answers each condition's people and trace, for a caller that records how they were found. On the client, in a client service provider's `boot()`:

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

`Editor` receives `UserScopeParamsEditorProps`: `value`, `onChange(params)`, `disabled`, `label` (the condition's accessible name, to use in the editor's own `aria-label`), and `error` with `errorId` while the condition cannot resolve: the picker shows the message below the editor, so mark the fields with `aria-invalid` and `aria-describedby={errorId}` rather than repeating it. It must fit a 390 px wide condition card. Always provide `validate`: saved configurations outlive code changes, and parameters it rejects are shown as invalid with Reset and Remove instead of reaching `isComplete` or the editor (an editor that still throws is caught the same way). Preview marks a condition `isComplete` rejects and asks the server nothing, as the server refuses the whole scope when it is used, and a preview is shown only beside the exact configuration it was made for. For a type that chooses records, such as departments, offer one or several the way the role condition does: render `UserScopeChoiceField` in the editor with the translated `options`, `value={params.departmentIds}`, `multiple={params.multiple === true}`, your own `searchLabel`, `placeholder`, `emptyText`, `multipleLabel` and `missingLabel`, and `onChange={(departmentIds, multiple) => onChange({ departmentIds, ...(multiple ? { multiple: true } : {}) })}`. A picker with `alwaysMultiple` renders this field as a multi-select without the switch and calls its change handler with `multiple: true`. Otherwise it shows a searchable single choice, or chips once its switch is on, keeps only the first value when the switch is turned off, and marks a saved value missing from `options`.

A type may offer several `choices`, one per shape of its parameters, each with its own title, `requires`, `defaultParams` and `matches`; `retired: true` keeps a type for saved conditions only; `describe(params, { t, subject, name })` says in full whom a saved condition names, with record names read through `loadNames`. Show saved conditions with `useUserScopeDescriber(subjectLabel?)` and a trace with `UserScopeTrace`.

`SpecificUsersEditor` and `RoleEditor` are exported for a page that wants the built-in editors elsewhere. A condition whose type is registered on neither side stays in the scope, shown as unavailable in the picker and refused by the server.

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

Holders of `invite` on `users` can create invitations through `POST /api/users/invitations` or `UsersClient`; choosing roles also requires `assignRole`. Results include a shareable link even when email succeeds. A queued invitation closed or rotated by another request returns `emailSent=false` without a link, while the other recipients still complete. Original inviters can renew with `sendEmail=false`, which invalidates the old link. Plugin-specific invitations must use their domain endpoint, which rechecks its own grants. Other managers may resend email but receive no link. Tokens last seven days; only hashes are stored. Each invitation has one email language: `locale` when given (it must be an application language, otherwise `INVALID_INVITATION`), else the caller's interface language when offered, else the application default. It is stored on the invitation, reused by resends and returned by the lookup; the accept page opens in it, and accepting stores the page's language as the new account's `i18n.locale`. Plugin domains that invite through `UserManagementService.invite` pass `locale` and the caller's request locale as `inviterLocale`.

New accounts register directly from the invitation link with a name and password; acceptance leaves `emailVerified=false`. Email delivery is optional: authorized original inviters can privately forward the link when the email channel is absent or fails. Email delivery requires an HTTP or HTTPS `app.publicOrigin`. Without it, only a manually shared link uses the request origin. Invitations with roles require full-directory `assignRole` access on creation and renewal, including when a different manager resends them. Delegated administrators may only add or remove application roles they hold, and cannot change their own roles or manage unrestricted accounts. Existing accounts must sign in with the invited email. Acceptance consumes only the supplied invitation and applies only its grants; handlers run in its transaction and roll back account creation on failure.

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
- Each `users` action is evaluated with its record scope: lists, counts and paging apply the `view` policy, and every account change checks the target against the policy of its own action, so a hidden account answers `404` and a visible account outside the action's scope `403`. Invitations that choose roles, and previously ejected handlers that still call `requireUserPermission('read')`, require full-directory access.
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

Deletion uses `DELETE /api/users/:userId?confirm=true` and `users/delete` authorization. Obtain an explicit user deletion request before calling it. Application role scopes can guard deletion and clean dependent credentials transactionally. Historical user identities are retained but cannot sign in or appear in management lists.

Invitations sent through a notification channel use `notificationService.sendDirect()` so credentials never enter notification message snapshots or job storage. This performs one bounded attempt without durable retries or deduplication. Failures retain safe status/category diagnostics without raw provider messages. The inviter can generate and privately deliver a new link if delivery fails. Historical notification snapshots are not rewritten.

## Creation defaults and existing applications

Apply an option scope’s `defaultValue` only when creating a new account. An explicit empty array takes precedence; editing uses saved roles and never reapplies defaults. Member is a visible direct role that can be removed. A roleless person retains authenticated account basics but no role-granted business access. Upgrade Authentication, Authorization, and Users together and stop old writers before applying database tasks. The User management pages ship with the plugin, so the upgrade updates them; only ejected copies are application-owned source that you merge yourself. The new Authorization seed preserves existing users before removing Member’s global assignment; never recreate that assignment in application seeds or startup reconciliation.

## Invitation email

Prefer application `mailers`, optionally selected by `users.invitations.mailer`, a field of `defineUsersConfig()` that must name a declared mailer and that System settings can change without a restart. Selection is explicit mailer, explicit legacy emailChannel, mailers.default, then implicit system-email. Application mailers work without the notification plugin. The legacy email channel uses `sendDirect()` without recording or retrying the message. Users stops new invitation work, closes its own sender and waits for sends in parallel; it waits through invitation bookkeeping before the database closes. A timed-out invitation retains its real in-flight slot and is never automatically resent. The outer application shutdown budget remains `APP_SHUTDOWN_TIMEOUT_MS`. Declare mailers with `defineMailersConfig` and explicit `mailerEnvironment` mappings from `@nocobase/app-server/mailers/config`; restart after changing senders. Existing invitation permissions, tokens, share links and manual resend remain unchanged.

## User language preferences

The users Client plugin automatically integrates with `useAppLocale()` through the optional `AppLocalePreferenceContext` from `@nocobase/app-client`. Explicit selections store a JSON string at `i18n.locale` in `userPreferences`. Restore a validated server value before browser cache; if absent or unsupported, use the application default without saving it. Do not migrate unowned legacy browser locales into an account. Anonymous choices remain separate, and identity transitions invalidate old locale operations, including when Authorization remounts providers.

For recipient-language jobs, import `resolveUserLocale` and `userPreferencesServiceToken` from `@nocobase/app-plugin-users/server` and `i18nToken` from `@nocobase/app-server/i18n`. Call `resolveUserLocale(container.resolve(userPreferencesServiceToken), container.resolve(i18nToken), userId)`: a supported string preference wins, then a supported application default, then `en-US`. Load that locale with `ensureLocaleLoaded` before calling `getFixedT(namespace, locale)`. Do not derive durable language from a request session or `Accept-Language`; request negotiation remains session `locale`, header, then default. The package README contains the complete example and cache compatibility notes.
