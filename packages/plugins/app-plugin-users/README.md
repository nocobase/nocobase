# @nocobase/app-plugin-users

Reusable user administration for NocoBase applications. The plugin provides
authenticated and authorized HTTP APIs, a typed client for an application's own
user management page, the invitation acceptance page, and a role-scope
extension point. Authentication remains the source of user and session data;
applications and business plugins remain responsible for roles and grants.

## Register the plugin

Register Authentication and Authorization before Users on both runtimes. The package declares `@nocobase/app-plugin-api-keys` as a required peer dependency, used by the preference and invitation routes to recognize API-key sessions, so the application must install it:

```ts
// client/plugins.ts
users();

// server/plugins.ts
users;
```

The plugin contributes User management under System settings (`/settings/users`, with the New user dialog and the Edit user drawer, read-only for members who may only view users) and the public invitation page at `/invite/:token`. The list's row menu offers Edit, Disable or Enable, Reset password, Revoke sessions and, when deletion is configured, Delete, each by the viewer's grants; holders of `invite` get an Invite users dialog and the open invitations under the list, with Copy new link (for the original inviter), Resend email and Revoke; `inviteComponentLoader` replaces the invitation page's implementation without changing its identity or path.

`INVITE_ROUTE_ID` from `@nocobase/app-plugin-users/client` identifies the invitation page, the route `inviteComponentLoader` overrides. `USERS_PAGE` and `USERS_ACTIONS` are exported from `@nocobase/app-plugin-users/client/routes`, and `USERS_ACTIONS` also from `@nocobase/app-plugin-users/server/route-kit`.

Declare the `users` configuration section with `defineUsersConfig()` from `@nocobase/app-plugin-users/server/config`, in place of `defineAppConfig`, as the Default template does in `server/config/users.ts`. It adds the `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` environment variables, read only while the user table is empty, and validates `users.invitations.mailer`, which must name a mailer declared in the application's `mailers` and can be changed from System settings without a restart; `permissionSets` and `invitations.emailChannel` apply after a restart.

Grant `pageAccess('settings.users')` for the navigation entry and `actionAccess('users', 'view')` for the directory. The New user route checks `actionAccess('users', 'create')`. The inherited profile routes check the page and apply the relevant actions to their data. Users does not create roles or grant access by itself.

`shared/access.ts` defines the page and all ten actions. The settings resource binds to Authentication's `user` collection. Choose a record scope for each bound action, for example `.grant(USERS_ACTIONS.view, { scope: 'allRecords' })`. A role without a positive scope relies on the application's data rules. Scope checks run before pagination and again inside account changes. A combined profile and role update must reach the account under both policies.

When Organization is enabled, **My department** follows the viewer's primary department and includes only people with the same primary department. An unassigned viewer matches nobody through this scope. Only trusted server code can set this attribute. The directory resolves `setPrimaryDepartmentToken` from `@nocobase/app-plugin-users/server/tokens`, a function `(connection, userIds, departmentId) => Promise<void>`, and calls it with its transaction connection, the affected person IDs and the department ID or `null`. The writer skips service accounts and deleted accounts.

The plugin registers three record-access scopes on Authentication's `user` collection. The role and data rule editors always offer My account (`users.self`). My department (`users.myDepartment`) requires at least one person with a department ID. Non-protected accounts (`users.nonProtected`) requires at least one protected person or executive. Deleted accounts and service accounts do not count. Without directory data, both options stay hidden. These checks affect the choices in the editor only. Existing rules still resolve by key.

## Upgrading existing grants

Back up the database and stop every server, worker and scheduled writer. Keep them stopped until all migrations finish. Never mix old processes with converted grants. The migration maps a wildcard directory read to page access and directory view for roles. Named accounts stay limited to their IDs. Keys retain explicit read access only. The upgrade log lists keys that lost page or human-only actions. Resolve unsupported legacy policies offline before retrying.

Keep the private `userAuthorizationJournal` through the rollback window. To downgrade, stop all writers and roll back the migration before starting the older application. Rollback refuses to overwrite grants edited since migration. Reconcile any conflicting edits offline.

## Customizing User management

Every page of User management and every API route of the plugin can be ejected into an application and changed there: `pnpm nocobase plugin eject users --list` names them. The plugin Skill's "Customize the User management pages" says what a copy is changed through.

Previously ejected account writes that use `requireUserPermission` and `submitUserChange` keep their original action names. Keep the call to `authorizeUserUpdate` in the update handler so profile edits and role assignments each enforce their own scope. A visible account outside the action scope returns 403. A hidden or missing account returns 404.

Previously ejected routes using `requireUserPermission('read')` or an array containing `read` can still serve administrators and members who can view the entire directory. Those handlers run unfiltered queries, so anyone with a narrower scope receives 403 before the query runs, even when requesting a single account they can normally see.

For new routes or to support scoped reads in an ejected route, use `guardUsers(container, 'view')` and obtain the policy with `await ctx.policy(USERS_ACTIONS.view)` on the authorization context. Apply `.withPolicy(policy)` to the repository before listing, counting, paging or looking up an account by ID.

## Server contracts

- `userManagementServiceToken` provides list, create, update, enable, disable,
  password reset, Session revocation, and role-scope replacement operations.
- `userRoleScopeRegistryToken` lets an application plugin expose its own role
  choices and assignment implementation through `UserRoleScope`.
- Role options may be marked non-assignable or non-removable when a scope needs
  to display protected assignments without letting user management change them.
  A scope can also declare that authenticated-subject defaults apply separately
  so a user management page does not present inherited access as a direct user role.
  Application-owned labels can provide an i18n key and namespace while keeping
  the plain label as a fallback.
- Scopes backed by a shared assignment store should implement optional
  `getMany()` so one user-list page does not issue one role query per user.
- Management routes require matching `users` actions. Creating a user requires both `create` and `assignRole`. Personal preferences require a sign-in session. Invitation lookup and acceptance use the invitation token.

Authentication owns the `user`, `account`, and `session` tables. This plugin
uses Authentication's public administration service and never duplicates or
directly owns those records. Creating a user and assigning application roles
uses one database transaction. Password reset and database Session revocation
also share a transaction, so a revocation failure does not leave the new
password committed. Duplicate administrator-created emails or usernames return
a stable `409 ALREADY_EXISTS` instead of exposing a database error.

## HTTP API

**View users** (`users/view`) is sensitive because the directory includes email addresses and role memberships. A holder can explicitly select it for a personal or system API key. The initial selection, **Everything I can do** and **Read only** omit it, as they do every sensitive action. A Same as me key has it when its owner does. It is not an agent default.

This permission covers the user list, individual profiles, options, scope types, scope candidates and scope resolution for the caller. Resolving for another subject requires `users/edit`. Only signed-in people with the appropriate grants can invite, create, edit, disable, enable or delete accounts, assign roles, reset passwords or revoke sessions.

| Method   | Path                                          | Requires                                                                        | Success                                                    |
| -------- | --------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `GET`    | `/api/users/me/preferences`                   | Signed-in session, no grant                                                     | `200 { data: { <key>: <value> } }`                         |
| `PATCH`  | `/api/users/me/preferences`                   | Signed-in session, no grant                                                     | `200 { data }`                                             |
| `PUT`    | `/api/users/me/preferences/:key`              | Signed-in session, no grant                                                     | `200 { data }`                                             |
| `DELETE` | `/api/users/me/preferences/:key`              | Signed-in session, no grant                                                     | `204`                                                      |
| `POST`   | `/api/users/invitations/lookup`               | Public; the invitation token is the credential                                  | `200 { data }`, `{ token }`                                |
| `POST`   | `/api/users/invitations/accept`               | Public; the token, and a session as the invited account for an existing account | `200 { data }`, `{ token, name, password, username? }`     |
| `GET`    | `/api/users/scopes/types`                     | `users/view`                                                                    | `200 { data: [...], meta: { total } }`                     |
| `GET`    | `/api/users/scopes/candidates`                | `users/view`                                                                    | `200 { data: [...], meta: { page, pageSize, total } }`     |
| `POST`   | `/api/users/scopes/resolve`                   | `users/view`; another `subjectId` also needs `users/edit` on that account       | `200 { data: { userIds, total, users, subject, traces } }` |
| `GET`    | `/api/users/options`                          | `users/view`                                                                    | `200 { data }`                                             |
| `GET`    | `/api/users/invitations`                      | `users/invite`                                                                  | `200 { data: [...], meta: { total } }`                     |
| `POST`   | `/api/users/invitations`                      | `users/invite`; roles also need full-directory `users/assignRole`               | `201 { data: [...] }`, one result per address              |
| `POST`   | `/api/users/invitations/:invitationId/resend` | `users/invite`; roles also need full-directory `users/assignRole`               | `200 { data }`                                             |
| `DELETE` | `/api/users/invitations/:invitationId`        | `users/invite`                                                                  | `204`, revokes a pending invitation                        |
| `GET`    | `/api/users`                                  | `users/view`                                                                    | `200 { data: [...], meta: { page, pageSize, total } }`     |
| `POST`   | `/api/users`                                  | `users/create` and `users/assignRole`                                           | `201 { data }`                                             |
| `GET`    | `/api/users/:userId`                          | `users/view`                                                                    | `200 { data }`                                             |
| `PATCH`  | `/api/users/:userId`                          | `users/edit` for profile fields, `users/assignRole` for `roleScopes`            | `200 { data }`                                             |
| `DELETE` | `/api/users/:userId?confirm=true`             | `users/delete`                                                                  | `204`                                                      |
| `POST`   | `/api/users/:userId/disable`                  | `users/disable`                                                                 | `200 { data }`                                             |
| `POST`   | `/api/users/:userId/enable`                   | `users/enable`                                                                  | `200 { data }`                                             |
| `PUT`    | `/api/users/:userId/roleScopes/:scope`        | `users/assignRole`                                                              | `200 { data }`                                             |
| `POST`   | `/api/users/:userId/resetPassword`            | `users/resetPassword`                                                           | `204`                                                      |
| `POST`   | `/api/users/:userId/revokeSessions`           | `users/revokeSessions`                                                          | `204`                                                      |

Every route that checks a `users` action also accepts an API key or an Agent explicitly given that action; without it the answer is `403`. `view`, `invite`, `create`, `edit`, `enable`, `disable`, `resetPassword` and `revokeSessions` are sensitive, and `delete` and `assignRole` are high risk, so no key or Agent takes them without someone ticking them, apart from a Same as me personal key, which takes every one its owner holds. Keys and Agents read the directory's own fields of an account, never its sign-in methods. The preference routes refuse every API key through `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server`. Lookup and acceptance are rate limited per token and per client address, and acceptance refuses API keys and scoped credentials. Without a user, a route answers `401`; without the action, `403`.

The invitation list holds pending and expired invitations only, so it is not paged. `lookup` needs no session and answers the invitation's `email`, `inviterName`, `summary`, `expiresAt`, `locale` and, when the account service reports it, `passwordPolicy` (`minLength`, `maxLength`), which the accept page checks and states. New accounts supply the invitation token, name and password to `accept`, with an optional username they can use to sign in. Usernames are trimmed and lowercased as in account creation; a username matching an existing username or email returns `409 USER_IDENTITY_CONFLICT`, leaving the invitation pending for retry. Existing accounts must authenticate with the invited email; supplied name, username and password do not change their account.

Each route is described, with its parameters, request and response schemas and error statuses, in the application's API document at `/api/swagger/docs` (JSON at `/api/swagger`, served to a signed-in user or a valid API key), under the `Users` tag with operation ids such as `usersDisableUser`.

The list accepts `page`, `pageSize` (default 20, capped at 100), `q` (name, username or email), `status`, and `roleScope` with `role`. Every input is validated: an unknown body field or an invalid value answers `400 INVALID_ARGUMENT` with reason `INVALID_INPUT`. Failures use the standard error body; branch on `error.reason`:

| Reason                                                                                                                                                                  | HTTP status and standard status                          | Domain           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------- |
| `INVALID_INPUT`: an unknown field or an invalid value, with one field violation per issue                                                                               | `400 INVALID_ARGUMENT`                                   | `app`            |
| `USER_NOT_FOUND`: no such account, or one hidden from the caller's `view` scope                                                                                         | `404 NOT_FOUND`                                          | `users`          |
| `ROLE_SCOPE_NOT_FOUND`                                                                                                                                                  | `404 NOT_FOUND` in the path, else `400 INVALID_ARGUMENT` | `users`          |
| `ROLE_SCOPE_REQUIRED`, `INVALID_ROLE_SCOPE_VALUE`, `INVALID_INVITATION`                                                                                                 | `400 INVALID_ARGUMENT`                                   | `users`          |
| `SELF_DELETE_NOT_ALLOWED`, `USER_DELETION_NOT_CONFIGURED`, `PROTECTED_ROLE_ASSIGNMENT`                                                                                  | `400 FAILED_PRECONDITION`                                | `users`          |
| `PROTECTED_ACCOUNT`, `ROLE_ASSIGNMENT_DENIED`, `SELF_ROLE_CHANGE_DENIED`, from the built-in `app` permission-set scope                                                  | `403 PERMISSION_DENIED`                                  | `users`          |
| `INVITATION_NOT_FOUND`: no invitation by that id, or, from `lookup` and `accept`, by that token (a field violation on `token`)                                          | `404 NOT_FOUND` or `400 INVALID_ARGUMENT`                | `users`          |
| `INVITATION_EXPIRED`, `INVITATION_ACCEPTED`, `INVITATION_REVOKED`, `INVITATION_SIGN_IN_REQUIRED`                                                                        | `400 FAILED_PRECONDITION`                                | `users`          |
| `INVITATION_CLOSED`: the invitation stopped being pending while it was resent                                                                                           | `409 ABORTED`                                            | `users`          |
| `INVITATION_LINK_FORBIDDEN`: `sendEmail=false` from someone other than the original inviter, or for a plugin invitation                                                 | `403 PERMISSION_DENIED`                                  | `users`          |
| `RATE_LIMITED`: too many `lookup` or `accept` requests                                                                                                                  | `429 RESOURCE_EXHAUSTED`                                 | `users` or `app` |
| `INVALID_PREFERENCE_KEY`, `INVALID_PREFERENCE_VALUE`, `TOO_MANY_PREFERENCES`                                                                                            | `400 INVALID_ARGUMENT`                                   | `users`          |
| `USER_PREFERENCE_IDENTITY_CHANGED`: `expectedUserId` differs from the signed-in user                                                                                    | `409 ABORTED`                                            | `users`          |
| `USER_SCOPE_TYPE_NOT_FOUND`, `INVALID_USER_SCOPE_PARAMS`, `USER_SCOPE_REFERENCE_NOT_FOUND`, `USER_SCOPE_SUBJECT_REQUIRED`, with a field violation `conditions.<index>…` | `400 INVALID_ARGUMENT`                                   | `users`          |
| `OPERATION_KEY_REQUIRED`: a write without `Idempotency-Key` when the application requires operation receipts                                                            | `400 INVALID_ARGUMENT`                                   | `users`          |
| `IDEMPOTENCY_UNAVAILABLE`: an `Idempotency-Key` when the application keeps no operation receipts                                                                        | `400 FAILED_PRECONDITION`                                | `users`          |
| `PRINCIPAL_REQUIRED`: a receipt-protected write without an authenticated principal                                                                                      | `403 PERMISSION_DENIED`                                  | `users`          |
| `LAST_ASSIGNMENT`                                                                                                                                                       | `400 FAILED_PRECONDITION`                                | `authorization`  |
| `USER_EMAIL_CONFLICT`, `USER_USERNAME_CONFLICT`, `USER_IDENTITY_CONFLICT` (on invitation, a field violation `emails.<index>`)                                           | `409 ALREADY_EXISTS`                                     | `authentication` |
| `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`                                                                                                                               | `400 INVALID_ARGUMENT`                                   | `authentication` |
| `INVALID_USERNAME`: not 3 to 30 letters, digits, underscores or dots (the `username()` plugin's rules), with a field violation on `username`                            | `400 INVALID_ARGUMENT`                                   | `authentication` |
| `SCOPED_KEY_FORBIDDEN`: a preference route called with a scoped API key or service-account key, or `accept` with any API key                                            | `403 PERMISSION_DENIED`                                  | `authentication` |
| `API_KEY_SESSION_FORBIDDEN`: a preference route called with an API key                                                                                                  | `403 PERMISSION_DENIED`                                  | `apiKeys`        |

A role scope reports a refusal by throwing `UserRoleScopeError(reason, message, status)` with domain `users`: `400` answers `400 INVALID_ARGUMENT`, `403` answers `403 PERMISSION_DENIED`, `404` answers `404 NOT_FOUND`, and `409` answers `400 FAILED_PRECONDITION`.

## User scopes

A user scope is an ordered list of conditions, `[{ type, params }]`, that names people, such as the approvers of a step. `userScopeServiceToken` from `@nocobase/app-plugin-users/server` resolves one: `resolve(conditions, { connection? })` resolves each condition in order, merges the results without duplicates with each person where they first appear, and leaves out disabled accounts and service accounts. Two types are built in: `users` (`{ userIds }`) and `role` (`{ scope, roles, multiple? }`, the role scope's `findUserIds`; `roles` holds one role unless `multiple` is true, or unless the flag is absent from settings saved before it existed, and several roles resolve in their configured order). A plugin that owns other data, such as departments or a reporting line, registers its own type with `register({ key, title, params, resolve })` in its provider's `boot()`, where `params` is a zod schema and `resolve(params, { connection })` answers user ids. It also calls `declareUserScope(container, { key, title, params, needs? })` in `register()`, so commands that only register providers, such as `nocobase approvals build`, can check conditions of that type through `declaredUserScopes(container)` without a database. An unregistered type, invalid parameters or a reference that no longer exists, such as a deleted role, throws `UserScopeError` with `code`, the condition's `index` and the offending `field`. `resolve(conditions, { subjectId })` names the person the scope is resolved for, such as whoever starts an approval; a type relative to a person, such as a department leader, reads `subjectId` from its resolve context and throws `USER_SCOPE_SUBJECT_REQUIRED` without one. `POST /api/users/scopes/resolve` takes an optional `subjectId` and otherwise resolves for the signed-in user; naming someone else requires `edit` on that user. The picker's `previewSubjectId` previews for someone else, and `previewUnavailable` keeps Preview off with a reason while that person is not known yet. A type that finds people in steps, such as through departments, may answer `{ userIds, trace }` instead of ids: `trace` lists `{ label, note?, userIds? }` with texts `{ text, i18nKey?, i18nNs?, values? }`. `explain(conditions, options)` takes what `resolve` takes and also answers each condition's people and trace, for a caller that records how they were found. `resolve(conditions, { connection })` reads everything, role existence included, through the caller's transaction.

Declare context dependencies with `needs(params)` on both the server and client, for example `({ field }) => ({ variables: ['values.' + field] })`. The server's `validate(conditions, { subject: true, variables: true })` checks normalized parameters and returns each condition's needs in order without resolving people. Omitted capabilities default to false. Pass the actual `subjectId` and read-only `variables` to `resolve`. The host validates paths and supplies trusted values. Missing context raises `USER_SCOPE_SUBJECT_REQUIRED` or `USER_SCOPE_VARIABLES_REQUIRED`. The HTTP preview accepts no variables.

Pass `scene={{ subject: false, variables: true, fields }}` to the picker to let editors use field metadata. By default neither capability is available. Set `requires` for fixed requirements and `explicitOnly: true` for types that must appear in the host's `scene.types` allowlist. Editors receive `scene` and should offer only supported options. Unavailable saved conditions remain visible with an error. Conditions needing variables cannot use the generic preview.

For a menu in sections, set `scene.groups`, an ordered list of `{ key, title }` with the keys `subject` (relative to a person), `fixed` and `variables` (read from the record); an empty group is hidden, and choices of a group left out are not offered while saved ones stay editable. `scene.subjectLabel` is what the host calls that person inside a sentence, such as "the applicant"; Users itself only knows a general word. When a condition depends on a person and `previewSubjectId` is not passed, Preview first asks whom to preview for (`previewSubjectLabel` titles the field) and then shows the people found and how, step by step.

A type may offer several `choices`, one per shape of its parameters, each with its own title, `requires`, `defaultParams` and `matches`; `retired: true` keeps a type for saved conditions only; `describe(params, { t, subject, name })` says in full whom a saved condition names, with record names read through `loadNames`. Show saved conditions with `useUserScopeDescriber(subjectLabel?)` and a trace with `UserScopeTrace`.

The routes under `/api/users/scopes` require `users/view`: `types` lists the registered types, `candidates` searches enabled people by `q` with `page` and `pageSize` (or looks up `ids`), and `resolve` takes `{ conditions, previewSize? }` and answers every resolved id with the first `previewSize` people named, the `subject` it resolved for and the `traces` of conditions that work in steps. Traces name only people the caller may view, and a trace that found nobody is `withheld` from a caller who cannot view every account, since it could reveal someone hidden.

On the client, `UserScopePicker` from `@nocobase/app-plugin-users/client` edits a scope: conditions can be added, reordered and removed, each edited by its type's editor, and Preview shows whom the server resolves them to. The types it offers come from `userScopeTypesToken`, which holds the built-in `specificUsersScopeType` and `roleScopeType`; another plugin adds its own `{ key, title, defaultParams, validate?, isComplete?, Editor }` in its client service provider's `boot()`, with the same `key` as its server type. Drag a condition card or use the arrow keys on its handle to change the order. Pass `alwaysMultiple` to choose several roles or other records directly, with the mode switch hidden. By default the role editor chooses one role, or several once its Multiple roles switch is on; `UserScopeChoiceField` is that field, for a type that chooses one or several records such as departments.

## Client contract

`UsersClient` is available from
`@nocobase/app-plugin-users/client/user-client` for App-owned UI that needs the
same API contract. It covers pagination, search, status and role filters,
account editing, enable/disable, password reset, Session revocation, and
application-provided role scopes.

The write methods `create`, `update`, `disable`, `enable`, `replaceRoleScope`, `resetPassword`, `remove` and `revokeSessions` take an optional trailing `signal?: AbortSignal` after the optional idempotency key, for example `disable(userId, idempotencyKey?, signal?)`; the signal abandons the request, as `useSubmission` does when its wait times out. `listScopeCandidates({ ids: [] })` answers an empty page without sending a request, because the server reads an empty list as no filter. `lookupInvitation()` returns `PublicUserInvitation`, whose optional `passwordPolicy` (`minLength`, `maxLength`) states the password lengths a new account accepts.

`UserForm`, the default New user and Edit user page exported from `@nocobase/app-plugin-users/client`, is a `React.lazy` component that loads the page when first rendered, which keeps the client entry free of an import cycle with the page. Render it inside a `<Suspense>` boundary, as route pages are.

## Personal preferences

Each signed-in person keeps small preferences of their own on the server, such as their language, their theme or whether a sound plays, so a choice follows them to every browser. The plugin stores them and never interprets one: the application names the keys.

- The `userPreferences` table (migration `202610020201_create_user_preferences`) holds one row per person and key, the value as JSON text of at most 4 KB, and at most 200 keys per person. A key is lower-case letters, digits, dots, dashes and underscores, starting with a letter (`theme.mode`, `inbox.chime`).
- `userPreferencesServiceToken` resolves `UserPreferencesService`: `list`, `get`, `set`, `setMany`, `remove` and `removeAll`, for whichever user the caller names.
- `/api/users/me/preferences` serves only the signed-in person's own: `GET /` answers `{ data: { <key>: <value> } }`, `PATCH /` sets several keys from an object, `PUT /:key` sets one from `{ value }`, `DELETE /:key` answers 204. It needs no grant but requires a signed-in session: `auth.required()` refuses a scoped API key and a service account's key, and `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server` refuses every other API key with `403 API_KEY_SESSION_FORBIDDEN`.

In the browser, `@nocobase/app-plugin-users/client/preferences` exports `useUserPreference(key, { defaultValue, parse?, legacy? })`, which returns `[value, setValue, { loaded, stored }]`. The server is the source of truth; a cache in `localStorage` lets the first frame paint with the last known values, and the server's replace them when they arrive. `legacy` reads a value the application kept in the browser before preferences existed: when the server holds nothing for the key, that value is written to it once. `UserPreferencesClient` and `useUserPreferenceStore` are the same API without the hook. A choice shows at once, but only values the server has confirmed reach the cache, so tabs of the same person, which follow each other through the cache's `storage` events, never see an unsaved value; when writes fail, the key shows its last saved value again.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-users lint
pnpm --filter @nocobase/app-plugin-users typecheck
pnpm --filter @nocobase/app-plugin-users test
pnpm --filter @nocobase/app-plugin-users build
```

## Authorization subject selector

When authorization is installed, the plugin registers the `user` subject type with its active-account filter and an administration selector. Searches reuse the user administration service with server-side pagination and return enabled accounts. Name resolution queries the requested IDs, including disabled accounts already referenced by a saved rule. Both callbacks require `users/view` before querying; the authorization plugin separately checks settings-page access and assignment writes.

## Permission-set integration

When the authorization plugin is installed, Users automatically registers the `app` permission-set scope. No application Provider is needed. Set `users.permissionSets: false` in application configuration when providing a replacement scope. Direct assignments remain separate from permissions inherited through authenticated users or other subjects. Protected unrestricted assignments cannot be changed through this scope.

## User deletion

Application role scopes can implement `assertCanAdminister(userId, actorId, action, connection)` to refuse an actor acting on a protected account, such as anyone but an owner changing an owner's profile or password. The routes call it with the authenticated principal for `update`, `disable`, `enable`, `reset-password`, `revoke-sessions` and `assign-role`, inside the action's transaction and before anything changes; a refusal answers `FAILED_PRECONDITION`. The service methods take the actor as an optional last argument; server-side calls that pass none are not checked.

`DELETE /api/users/:userId?confirm=true` requires the `users/delete` action and the `confirm=true` query parameter, and answers `204`. The service also rejects deleting the acting user. Application role scopes can implement `assertCanDelete(userId, actorId, connection)` and `onDelete(userId, connection)` to protect owned resources and remove credentials in the same transaction. Users does not grant access by default. `GET /api/users/options` reports `deletionEnabled`, whether some scope implements both hooks, and the list offers Delete only then and never for the viewer's own account. Failed cleanup rolls back the deletion. Repeating a deletion changes nothing and answers `404 USER_NOT_FOUND`.

Deletion removes the user from management lists, revokes sessions and removes sign-in accounts. Authentication retains a disabled identity with `deletedAt` and `deletedBy` for historical attribution; it cannot be re-enabled through user management. Email and username remain reserved. The authenticated deletion route emits a structured `user.delete` security event without credentials. Revoking an invitation is audited as `usersRevokeInvitation` and emits `user.invitation.revoke` with the invitation id.

## Account events

Resolve `userAccountEventsToken` from `@nocobase/app-plugin-users/server` to subscribe to account changes in your plugin provider's `boot()`. Each listener receives a `UserAccountEvent` with `type` (`disabled`, `enabled`, or `deleted`), `userId`, `actorId` (a string ID or `null` when the caller supplies no actor), and `occurredAt` (an ISO 8601 timestamp for the change).

```ts
import { userAccountEventsToken } from '@nocobase/app-plugin-users/server';

// In your provider's boot()
const unsubscribe = this.app.container
  .resolve(userAccountEventsToken)
  .subscribe((event) => {
    this.accountStatusCache.delete(event.userId);
  });
// Keep unsubscribe and call it in your provider's shutdown().
```

Users broadcasts after the outermost transaction commits. Rollbacks and repeated operations that leave the account in the same state emit no event. Each listener runs independently of the account response, and Users logs listener failures. Keep handlers lightweight and use your own transactions or background jobs for longer work.

Delivery is best effort within the application instance that performed the operation. Events have no persistent log or retries. A process exit between commit and handling, or an error in a listener, can lose an event for that listener. Direct database writes bypass the broadcast. Consumers that need reliable processing should reconcile with current account state at startup and make repeated processing safe.

## Invitation links

Authorized inviters receive `inviteUrl` on creation, regardless of email delivery. An invitation closed or rotated before its queued send returns `emailSent=false` without a link; other recipients still complete. The original inviter can renew with `POST /api/users/invitations/{invitationId}/resend?sendEmail=false`; choosing roles still requires `assignRole`. Plugin invitations must use their domain-authorized endpoint. Other managers can resend email but do not receive links. Invitation lists never expose tokens. Renewal invalidates the previous invitation token; acceptance applies only the supplied invitation.

New accounts register directly from the invitation link with a name and password; acceptance leaves `emailVerified=false`. Email delivery is optional: authorized original inviters can privately forward the link when the email channel is absent or fails. Email delivery requires an HTTP or HTTPS `app.publicOrigin`. Without it, only a manually shared link uses the request origin. Invitations with roles require full-directory `assignRole` access on creation and renewal, including when a different manager resends them. Delegated administrators may only add or remove application roles they hold, and cannot change their own roles or manage unrestricted accounts. Existing accounts must sign in with the invited email. Acceptance consumes only the supplied invitation and applies only its grants; handlers run in its transaction and roll back account creation on failure.

Invitations sent through a notification channel use `notificationService.sendDirect()` so credentials never enter notification message snapshots or job storage. This performs one bounded attempt without durable retries or deduplication. Failures retain safe status/category diagnostics without raw provider messages. The inviter can generate and privately deliver a new link if delivery fails. Historical notification snapshots are not rewritten.

Batch invitations send at most five emails concurrently with a shared 30-second mail-delivery budget. Links are returned even when the budget is exhausted: `emailSent=false` also covers an unattempted or uncertain delivery. Timed-out providers may still complete delivery; no automatic retry is scheduled. Authorized inviters can copy the returned link or resend the invitation.

Management clients can retrieve the latest account and role scopes with `UsersClient.get(userId)` (`GET /api/users/:userId`), protected by the same authenticated `users/view` boundary as the list. List requests accept `sort: 'name' | 'email' | 'createdAt'` and `order: 'asc' | 'desc'`; sorting occurs before pagination and IDs break ties. Omitting sorting lists the newest accounts first. `GET /api/users/options` also returns `passwordPolicy` (`minLength`, `maxLength`) when the account service reports it, which the New user and Reset password dialogs state.

A user editor can submit profile fields and `roleScopes` together through `PATCH /api/users/:userId`. Profile fields require `edit`, scopes require `assignRole`, and a combined update requires both. Every submitted change commits in one transaction; any failure rolls the whole update back. Omitted scopes remain unchanged, and profile-only payloads retain their existing behavior.

## Explicit Member assignments

New accounts default to a saved, editable Member role. Omitted creation scopes use the default; an explicit empty role list stays empty. See [Member roles and the upgrade checklist](MEMBER-ROLES.md) for existing-user preservation, account basics, and the upgrade checklist.

## Durable language preferences

When users and i18n are registered, the users Client plugin integrates language selection automatically. An explicit selection stores a JSON string under `i18n.locale` in the existing `userPreferences` table through `UserPreferencesService` and the authenticated preferences API. No migration or user column is required. The generic i18n library has no dependency on users.

For a signed-in account, a supported saved string takes precedence over browser storage. A missing, malformed or unsupported preference falls back to `i18n.defaultLocale`, then `en-US`. Initial loading uses the application default until the server answers; it never adopts another account's cached language. Defaults and legacy `nocobase.locale:<mount path>` values are not automatically written to an account. The first explicit language selection creates its durable preference. This deliberately avoids guessing who owned a browser's historical choice.

Identity-bound preference reads include `expectedUserId` in the query, and single-value writes include it in the JSON body. The server returns `409 USER_PREFERENCE_IDENTITY_CHANGED` if the authenticated owner differs, preventing old requests from using newly switched credentials. This precondition is optional for existing API clients.

The shared runtime, application-scoped browser locale and session `locale` are synchronized after restoration and selection. Anonymous choices use a separate `nocobase.guest-locale:<mount path>` key when users is registered, so signing out restores the guest choice or application default. Applications without users retain the existing `nocobase.locale:<mount path>` behavior. The old unscoped preferences cache is ignored; caches now include the mount path, and in-memory stores are separated by API client, user and authentication session. Identity changes replace the previous identity's interface with a loading indicator until its language is replaced. A selection loads the language, tells the server and saves the preference before the interface switches, so a failure leaves all of them in the previous language; another tab of the same person follows a saved selection. Writes and locale changes are ordered; expired identity work cannot issue queued preference writes or overwrite the current browser state.

Request language and durable recipient language are different. HTTP translation continues to resolve a valid session `locale` before `Accept-Language`, then the application default and framework fallback. The users Client integration refreshes that session value on identity changes and language selection, so an old session value does not override a restored choice. A header changes request negotiation only; it never creates a durable preference. The one exception is an accepted invitation: the new account starts with the language its accept page showed, which opens in the invitation's language. Before Client synchronization, API-only callers retain the request negotiation rules. Server-supported languages and client-supported languages can differ: the locale endpoint retains its English fallback for a client-only locale.

Background jobs should resolve the recipient's language explicitly; they must not use the worker's runtime current language or the triggering request's session. `resolveUserLocale` validates the stored type and exact membership in the Server runtime's supported locales, falling back to a supported application default and finally `en-US`. It does not change the shared runtime or swallow database failures.

`UserPreferencesService.get(userId, key, connection?)` accepts a caller-owned transaction connection. Pass it when resolving preferences inside a transaction to read its current data and avoid acquiring a second pooled connection.

```ts
import { i18nToken } from '@nocobase/app-server/i18n';
import {
  resolveUserLocale,
  userPreferencesServiceToken,
} from '@nocobase/app-plugin-users/server';

const runtime = app.container.resolve(i18nToken);
const locale = await resolveUserLocale(
  app.container.resolve(userPreferencesServiceToken),
  runtime,
  userId,
);
await runtime.ensureLocaleLoaded(locale);
const t = runtime.getFixedT('@your/plugin', locale);
const subject = t('notifications.subject');
```

Direct callers of `UserPreferenceStore.set()` now receive a rejected promise when persistence fails or its identity guard expires; handle that rejection. The `useUserPreference` setter retains its existing fire-and-forget behavior and reports failures through the store's error callback. A failed older write cannot reload over a newer queued choice.
