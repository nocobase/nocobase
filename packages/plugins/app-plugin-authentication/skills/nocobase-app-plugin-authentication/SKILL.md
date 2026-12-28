---
name: nocobase-app-plugin-authentication
description: 'Build authentication requirements in a NocoBase 3 application: protect API routes and pages with the session, read and refresh the session in the browser, customize the login, registration and password pages, add sign-in methods such as social login, OIDC or a custom Better Auth plugin, turn on two-factor authentication, enable official Better Auth plugins (device login for a CLI, bearer tokens, organizations, passkeys) with the migration their tables need, manage account lifecycle from server code, and configure secrets, cookies and shared storage for deployment.'
metadata:
  short-description: Build authentication into a NocoBase 3 application
  domain-owner: '@nocobase/app-plugin-authentication'
---

# Authentication development

Use this Skill when an application built on `@nocobase/app-plugin-authentication`
needs anything about who the caller is: protecting a route or page, reading the
current user, changing the sign-in pages, adding a sign-in method, disabling
accounts, or preparing authentication for deployment.

Do not use it for what a signed-in user may do — that is
`nocobase-app-plugin-authorization` — or for the user administration page,
which is `nocobase-app-plugin-users`. Do not modify the plugin's own source,
migrations, or `dist/`; everything below is done in the application.

The plugin wraps Better Auth. Application configuration is Better Auth
configuration, and every Better Auth plugin, social provider, and hook is
available through it. Read the installed Better Auth version's documentation
for option details; this Skill covers where those options go in a NocoBase
application and what the plugin adds on top.

Enable an official Better Auth plugin before writing anything of your own: device login for a CLI (`deviceAuthorization()` with `bearer()`), organizations and passkeys all exist upstream, and each needs only configuration, an application migration for its tables, and its UI. [Enabling an official Better Auth plugin](references/better-auth-plugins.md) covers the rule, the schema check and the migration.

## Ejectable pages and endpoints

All five settings and guide pages and the four `/api/authentication/*` route units (`GET /capabilities`, `GET /settings`, `PATCH /settings`, `GET /providers`) can be ejected. The capabilities endpoint stays public because the sign-in page reads it before sign-in. Better Auth still owns the configuration-dependent `/api/auth/*` protocol, including sign-in and its generated documentation. Its protocol routes follow the configured Better Auth plugins.

The ejected Authentication settings page uses `useAuthenticationSettingsPage` and composes the configuration warning and the Methods, Registration, Password and Session panels. The Account and security page uses `useAccountSecurity` and composes separate profile, password, device and linked account panels. Import these pieces from the `client/page-parts/*` entry used by the copied page.

Run `pnpm nocobase plugin eject authentication --list` to list the units, or copy and register the units you want to customize.

```sh
pnpm nocobase plugin eject authentication authenticationSettings authenticationListProviders
```

## Public surfaces

Server, from `@nocobase/app-plugin-authentication` (the root entry is the
server entry) or `@nocobase/app-plugin-authentication/server`:

- `authenticationToken` resolves the `Auth` instance: `required()`,
  `optional()`, `getSession(headers)`, `handler(request)`, `signInUser(userId, request)`,
  `withTransaction(transaction, work)`.
- `AuthEnv` types a Hono router whose routes read `context.get('auth')`.
- `userAdministrationServiceToken` resolves `UserAdministrationService`:
  `list`, `get`, `create`, `update`, `disable`, `enable`, `resetPassword`,
  `revokeSessions`, `remove`, `removeMany`, `withConnection`, `findPeopleByIds`, `historicalPersonNames`, `listPeople` and `countPeople`. See [trusted directory reads](references/user-lifecycle-and-deployment.md#reading-a-person-directory) for authorization and field limits.
- Register transactional cleanup through [beforeUserRemovalToken](references/user-lifecycle-and-deployment.md#joining-account-removal).
- `defineAuthConfig({ defaults, fields?, env?, validate?, public? })` declares the application's `auth` section in `server/config/auth.ts` in place of `defineAppConfig`, adding the plugin's validation, `AUTH_*` environment mappings, live-editable paths and the public fields the sign-in pages read.
- `AuthConfig` is Better Auth's `BetterAuthOptions` with `authenticators`, the type of the application's `server/config/auth.ts`. `auth.authenticators` lists the ways to sign in as plain data that applies without a restart; `authenticatorTypesToken` and `defineAuthenticatorVariant()` let a plugin add a type. See [authenticators](references/authenticators.md). User initialization configuration lives separately under `users.initialAdmin`.
- `createAuthentication`, `databaseAdapter`, `createAuthStorage` build an
  instance outside the application runtime, mainly in tests.

Client, from `@nocobase/app-plugin-authentication/client`:

- `authentication()` is the registration factory. It mounts one React provider and registers two settings pages, so the application declares neither:
  - System settings › Accounts › Authentication (`/settings/authentication`, route id `AUTHENTICATION_SETTINGS_ROUTE_ID`). The route declares `authz: pageAccess('settings.authentication')`, so opening the page takes the `access` grant on that page; the data it shows takes the `authentication.settings` settings item's `read` action, and it adds, changes, tests, turns off and deletes authenticators and edits the password, registration and session settings in place for whoever also has its `configure` action. `/settings/authentication/sso` (`AUTHENTICATION_SSO_GUIDE_ROUTE_ID`), the former single sign-on guide, leads to that page; the passkey guide at `/settings/authentication/passkey` (`AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID`) is opened by its address.
  - Personal settings › Account › Account and security (`/me/security`, `ACCOUNT_SECURITY_ROUTE_ID`), open to every signed-in person: sign-in details, change password, signed-in devices (command-line sign-ins included) and linked single sign-on or social accounts, all through Better Auth's own endpoints.
  - `useAuthenticatorSignInMethods([passwordMethod])` and `useAuthenticatorSignInButtons()` give the sign-in page a tab or button for every authenticator in use, as the default template's `client/pages/auth/login.tsx` does; the application then declares neither of the two options below. See [offering more than one sign-in method](references/client-session-and-pages.md#offering-more-than-one-sign-in-method).
  - `authentication({ signInButtons: ['github'] })`, for a page with fixed buttons, names the providers the application's sign-in page shows a button for; the settings page marks the other providers in use as not shown on the sign-in page. Left out, the authenticators in use count as shown and a provider configured in code is marked.
  - `authentication({ signInMethods: ['ldap'] })` names, by the `id` each plugin passes to `signInMethodsToken.add()`, the sign-in methods other plugins add whose entry the sign-in page renders, such as the LDAP tab. Once declared (`[]` for none), the settings page marks any other enabled method with a sign-in entry "This is on, but your sign-in page doesn’t show it"; without the option, every enabled method with a sign-in entry counts as shown. Name each method or provider there when you add it to `client/pages/auth/login.tsx`.
  - Replace a whole page with `authentication({ settingsComponentLoader, accountSecurityComponentLoader })`, or with `routeComponentOverrides` naming the route ids above. See [client session and pages](references/client-session-and-pages.md#the-settings-pages).
- `useSessionIdentity()` returns `<user id>:<session id>`, or `null` while nobody is signed in or outside the provider; going from a value to `null` is a sign-out;
- `useAuthentication()` returns `{ client, session, isPending, refresh }`;
  `useAuthenticationClient()` returns the Better Auth client alone. `refresh()` rejects and keeps the current session when the session read fails with a 5xx, a 429 or a network error; only an answer that nobody is signed in clears it. After a confirmed `client.signOut()` call `signedOut()` instead, and after a password change that renews this device's session call `adoptSession(token)`. See [client session and pages](references/client-session-and-pages.md#reading-the-session).
- `RequiredAuthentication`, `GuestAuthentication`, and
  `AuthenticationGuard({ mode })` gate a route subtree on the session.
- `AuthConfig` is Better Auth's client options with `authenticators`, the type of the application's
  `client/config/auth.ts`. A plugin adds the client plugin of its authenticator type through `clientAuthenticatorTypesToken`.
- `authenticatorPlaceholdersToken` resolves a registry of authenticator types that are not running yet, empty by default; the settings page offers them when an authenticator is added and says how to activate them. See [authenticators](references/authenticators.md#offer-a-type-that-is-not-running-yet).
- `authenticationClientToken` is the client's service token, used to stub the
  client in component tests. `authenticationPermissionCheckToken` is how the plugin's pages ask whether the signed-in person holds a permission; the authorization plugin binds it.
- `usePasswordSignInAvailable()`, `useSignUpAvailable()` and `usePasswordResetCapability()` tell the sign-in pages whether password sign-in, self-registration and password reset are available, so a sign-in page of your own leaves out its password form while an administrator has password sign-in off; `useAuthenticationSettings()` and `useAuthenticationProviders()` load the settings and provider directory for application-owned pages.

Headless actions, from `@nocobase/app-plugin-authentication/client/actions` (also re-exported from `/client`): `usePasswordLogin`, `usePasswordRegistration`, `usePasswordResetRequest`, `usePasswordReset`, each returning `{ submit, isPending, error }`; the last three also return `isSuccess`. `error` is `{ message, code? }`: `code` is the server's error code (or `RATE_LIMITED`, `NETWORK_ERROR`), and `message` is the plugin's localized text for that code, a generic message for an unknown code, never the server's English message. `useAuthenticationErrorResolver()` returns the same resolver, turning any failed Better Auth client call into that `{ message, code }` for a custom form or page. The login input is `{ identifier, password }` and carries no redirect target: once the session is refreshed, the guest route sends the person to its `?redirect=` path, or `/`.

HTTP: every Better Auth endpoint is served under `/api/auth/*` by the plugin's own route. A Better Auth plugin's endpoints appear there automatically. Besides it the plugin serves: the public `GET /api/authentication/capabilities` (whether password sign-in and password reset are available); `GET /api/authentication/settings`, the effective sign-in settings, where each comes from (`env` with the variable's name, `file` for `config.yml`, `code`, or `default`), the problems to fix and, per sign-in method, a status of `enabled`, `incomplete`, `disabled`, `error` or `notConfigured` with `incompleteProviders` naming the single sign-on or social providers that lack a required setting and `failedAuthenticators` the authenticators left out and why, for a signed-in person granted `read` on the `authentication.settings` resource (`resource:authentication.settings`; older grants address it as `settings:authentication.settings`); `PATCH /api/authentication/settings`, which saves the settings the response marks `editable` and also requires the `configure` action, and refuses to turn off the last way to sign in with `400` `AUTHENTICATION_LAST_SIGN_IN_METHOD`; `GET /api/authentication/providers`, the single sign-on and social providers a signed-in person can link, by id and name; the public `GET /api/authentication/signIn`, the sign-in page's entries besides the password form; and the authenticators' administration under `/api/authentication/settings/authenticators` ([authenticators](references/authenticators.md#manage-them-over-http)). The settings routes accept a person's session only, not an API key. The settings response never holds a secret, a signing key, a client id or secret, or a mail credential.

Sign-in methods from other plugins: `signInMethodsToken` resolves a registry another plugin adds a row to at boot, `container.resolve(signInMethodsToken).add({ id, title: { key, ns, defaultValue }, description?, config?, authenticatorType?, signInEntry?, entryTitle?, detailsPath?, describe: () => ({ status: 'enabled' | 'notConfigured', configPath?, entryLabel?: { label?, labels? } }) })`, after checking `container.has(signInMethodsToken)`; it returns a function that removes the row. `authenticatorType` names the authenticator type behind the method when it allows one entry: the page then shows that entry's settings with the method, and reports it as `disabled` or `error` while it is off or left out. The API keys plugin adds its `api-key` row this way, so the row disappears with the plugin. `describe()` runs on each request for the settings and returns no secret. `signInEntry: true` says the method has an entry on the sign-in page, which the application renders and declares with `authentication({ signInMethods: [id] })`; `entryLabel` is the name the application configured for that entry (one `label`, `labels` by locale), which the settings page shows instead of the method's title, and `entryTitle` the entry's name while none is configured, as the sign-in page shows it. A plugin that configures a single sign-on or social provider for its own use, such as a platform's `genericOAuth()` provider, marks it internal with `container.resolve(signInMethodsToken).hideProvider(providerId)`: the settings page and `GET /api/authentication/providers` then leave it out, so it does not count as a configured provider or appear under linked accounts, and the plugin adds its own row with `add()` to show its status.

Permission: this plugin cannot depend on `@nocobase/app-plugin-authorization`; the authorization plugin binds its `Authorization` instance to `authenticationAuthorizationToken`. When that binding exists, this plugin defines the `authentication.settings` resource (actions `read` and the high-risk `configure`, used on the `settings.authentication` page) and binds `authenticationSettingsAccessToken` (`read`) and `authenticationSettingsConfigureAccessToken` (`configure`), the checks `requireAuthenticationSettings()` and `requireAuthenticationSettingsConfigure()` from `@nocobase/app-plugin-authentication/server/route-kit` put after `auth.required({ scopedKeys: true })`; an application may bind either token first to replace the check. Without the authorization plugin both settings routes answer `403` `AUTHENTICATION_SETTINGS_FORBIDDEN` to everyone.

API document: the plugin lets a signed-in session read the App's OpenAPI document at `GET /api/swagger` and its Swagger UI at `GET /api/swagger/docs`; an anonymous request gets `401` with `error.reason` `API_DOCS_UNAUTHENTICATED`, and `@nocobase/app-plugin-api-keys` adds API keys as a second way in. The plugin also merges Better Auth's endpoints into that document from Better Auth's own OpenAPI generator, at their full `/api/auth/...` paths and tagged `Authentication`, so a Better Auth plugin added to `auth.plugins` or by an authenticator is documented without further work. Browser-only steps are left out: `/sign-in/social`, `/link-social`, `/callback/{id}`, `/verify-email`, `/reset-password/{token}`, `/delete-user/callback` and `/error`. Do not add Better Auth's `openAPI()` plugin: it would publish its own unauthenticated `/api/auth/reference` page and schema route.

## Choose the task path

| The task is                                                                                                     | Read                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Require or read the session in an API route, compose with authorization, test it                                | [protecting routes](references/protecting-routes.md)                                                                           |
| Read the user in a component, sign out, gate a page, change the login pages, add SSO buttons                    | [client session and pages](references/client-session-and-pages.md)                                                             |
| Add GitHub, Google, OIDC, magic link, or another sign-in method                                                 | [adding sign-in methods](references/adding-sign-in-methods.md)                                                                 |
| Turn a sign-in method on or off without a restart, configure one in `config.yml`, or provide a type of your own | [authenticators](references/authenticators.md)                                                                                 |
| Turn on two-factor authentication (2FA, TOTP)                                                                   | [Two-factor authentication](references/authenticators.md#two-factor-authentication)                                            |
| Enable any official Better Auth plugin: CLI device login, bearer tokens, organizations                          | [Better Auth plugins](references/better-auth-plugins.md)                                                                       |
| Use the active database transaction from an authentication hook or resolver                                     | [Using the current authentication transaction](references/better-auth-plugins.md#using-the-current-authentication-transaction) |
| The identity platform uses a protocol Better Auth cannot express                                                | [custom Better Auth plugin](references/custom-better-auth-plugin.md)                                                           |
| Disable or reset an account from server code, add user fields, send reset emails, deploy                        | [user lifecycle and deployment](references/user-lifecycle-and-deployment.md)                                                   |

Read only the reference the task needs.

## Ownership

- The plugin owns the protocol, the `user`, `session`, `account`, and
  `verification` collections and their migrations, session validation, the
  guards, the headless actions, and the `/api/auth/*` route.
- The application owns `server/config/auth.ts`, `client/config/auth.ts`, the
  four guest routes in `client/routes.ts`, the pages in `client/pages/auth/`,
  the authentication UI in `client/extensions/nocobase-auth-*/`, its own migrations for any
  schema a sign-in method adds, and every environment variable and secret.
- The plugin also owns the Authentication and Account and security settings pages; the application replaces them through `routeComponentOverrides` rather than declaring its own.
- Authorization owns roles and grants; this plugin declares its own `authentication.settings` resource through it. Users owns the administration page. The
  application's own code decides which roles exist.
- The plugin's `skills/` source is authoritative. `.agents/skills/` is a
  synchronized copy and must not be edited.

## Reversible UI customization

Prefer props and page composition in `client/pages/auth/`, then new application components, over editing the UI Library blocks in `client/extensions/nocobase-auth-*/`. Reuse the headless authentication actions in custom forms. Disabling registration or another feature should preserve its pages and components, conditionally disable the route, and hide its entry points so it can be restored. The server must still reject the disabled operation. Read [client session and pages](references/client-session-and-pages.md) for the implementation and verification rules.

## Constraints

- Mounting under `/api` authenticates nothing. A route is protected only by `auth.required()` on it. `auth.optional()` accepts anonymous requests but still rejects invalid credentials and untrusted cookie write origins. Without a configured authentication base URL, cookie write checks derive the trusted origin from each request URL using Better Auth's trusted-proxy-header policy; the `Origin` header is checked against that origin, never used to establish trust.
- Browser guards are navigation, not security. The server authenticates every
  request independently.
- Configuring a Better Auth plugin changes no database. Any model or field it
  needs is an application migration in `database/main/migrations/`; never copy or
  edit the plugin's migrations, and never let Better Auth alter tables.
- Sessions and cookies are created by Better Auth only. Do not mint a second
  token, store a session in `localStorage`, or resolve identity from a client
  claim.
- Bind an external identity by a stable `issuer + subject`, never by an
  unverified email. Merging accounts on email is a product decision that has to
  be stated explicitly before it is implemented.
- Secrets stay in server configuration or environment. Nothing under `client/`
  may read one.
- Never log a password, session token, verification value, ticket, or OAuth
  token. Log user ids, request ids, and outcomes.
- A disabled account is rejected at sign-in with `403 ACCOUNT_DISABLED`, and
  its existing sessions and realtime connections are revoked at once. A
  disabled or deleted account is refused on every `/api/auth/*` endpoint too,
  whatever credential it presents (session, cached cookie, API key). Do not
  add a parallel "active" flag.

## Verification

- Anonymous requests to a protected route return `401` with the standard error body, `error.reason` `AUTHENTICATION_REQUIRED`; the same request with a session returns the route's own response.
- An authenticated request that lacks permission returns `403` from
  authorization, not `401`.
- A `required` route redirects an anonymous browser to `/login`; a `guest`
  route redirects a signed-in browser to `/`.
- After sign-out the previous cookie no longer authenticates.
- A new sign-in method signs a new user in, signs an already bound user in,
  rejects an invalid, expired, or reused credential, and creates exactly one
  binding under concurrent first sign-ins.
- A migration added for a sign-in method runs `up` and `down` against a real
  test database.
- The application passes `lint`, `typecheck`, `test`, and `build`. Skill
  synchronization alone proves only that the copy matches this source.

## Trusted plugin API

`Auth.pluginApi<TPlugin>(pluginId)` returns only the registered plugin’s API methods through Better Auth’s normal dispatch, including before and after hooks. It does not expose the full authentication context and does not authenticate a caller. `Auth.forConnection(connection)` binds those operations to a caller-owned transaction. Consumers still enforce authorization; HTTP-specific hooks must explicitly check for `request` or `headers` instead of accidentally denying trusted server calls.

`Auth.withTransaction(transaction, work)` gives trusted server code, such as a sign-in method's plugin, typed user and account operations on a transaction it owns: find a user by id, email or username, find an account by `providerId + accountId`, list a user's accounts, create a user with a linked account, link an account, update a profile, lock a user's row, and run other Better Auth calls bound to the transaction. Use it instead of reaching into Better Auth's context; see [writing users and accounts in your own transaction](references/custom-better-auth-plugin.md#writing-users-and-accounts-in-your-own-transaction).

## Initial administrator

Before the first seed run, set `users.initialAdmin.username`, `users.initialAdmin.email` and `users.initialAdmin.password` in application configuration to customize the bootstrap account. Omitting the entire node preserves `nocobase` / `admin@nocobase.com` / `admin123` outside production; with `NODE_ENV=production` the seed refuses to run without `users.initialAdmin`, or with a password that is still a `config.example.yml` placeholder such as `admin123`. An explicit node requires a nonempty password between `auth.emailAndPassword.minPasswordLength` and `maxPasswordLength` (8 and 128 by default) and defaults the username to `nocobase` and the email to `admin@nocobase.com`. Usernames contain 3–30 letters, digits, underscores or dots, emails must be valid addresses, and both are stored lowercase. Initialization only runs when the user table is empty, hashes the password and grants the newly created account root permission through the authorization plugin. After initialization, configuration changes do not reset accounts or rerun the recorded seeds. The root permission seed selects the administrator by the same configured username. Use the user administration service for subsequent account changes. Do not edit historical seeds or add a competing administrator seed.

## Trusted server session creation

`Auth.signInUser(userId, request, { clientAddress }?)` creates an ordinary browser session for an existing enabled person account after trusted server code has authorized that sign-in. It returns a `Response`; the caller checks its status and forwards its `Set-Cookie` headers. Better Auth applies the configured session hooks and cookie attributes, without reading or changing the password. There is no HTTP endpoint for this method. The calling plugin owns the access policy: Demo Mode uses it only while public quick sign-in is enabled. This method does not grant permissions or replace authentication for ordinary public login routes.
