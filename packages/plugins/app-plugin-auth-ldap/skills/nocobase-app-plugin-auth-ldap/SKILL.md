---
name: nocobase-app-plugin-auth-ldap
description: >-
  Add LDAP or Microsoft Active Directory sign-in to a NocoBase 3 application with
  @nocobase/app-plugin-auth-ldap: register the plugin, add one or more LDAP
  authenticators, or declare the `ldap` configuration section of a single directory, offer the "directory account" method on the sign-in
  page, map directory groups to permission sets, and react to LDAP sign-ins from
  application code (域账号登录、AD 登录、LDAP 认证). Not for OAuth, OIDC or SAML
  single sign-on (use the authentication Skill's sign-in methods), and not for
  writing a sync source for another system (use the user sync Skill). Also covers syncing the users and departments
  of the directory through System settings › User sync (LDAP / AD 用户同步、同步组织架构).
metadata:
  short-description: LDAP / Active Directory sign-in
  domain-owner: '@nocobase/app-plugin-auth-ldap'
---

# LDAP / Active Directory sign-in

The plugin's README (`node_modules/@nocobase/app-plugin-auth-ldap/README.md`) is the reference for every setting, the Active Directory and OpenLDAP examples and troubleshooting. This Skill is the order of work and what to verify.

## Choose the way first

- **LDAP authenticators** are the default for a new directory, and the only way to have several. After `pnpm nocobase plugin register auth-ldap`, an administrator adds the type LDAP / Active Directory on System settings › Authentication, or the deployment declares `auth.authenticators.<name>` with `type: ldap`. No `ldap(runtime)`, `ldap` section or `methods` entry is needed. The README's "LDAP authenticators" section has the example and the differences: `url` is a list, `attributes.id` is always set, `ldap://` uses StartTLS by itself, and `groups`, client certificates and timeouts come from the deployment only.
- **The `ldap` section with `ldap(runtime)`** serves one directory and what an authenticator does not cover, such as labels per locale and the details page. Leave an application that already uses it as it is unless asked to move it. To move it, name the authenticator after the section's `providerId` (`ldap` by default) and keep `attributes.id`: that name is what links people to their existing users. Then set `ldap.enabled` to `false`.

The workflow below is for the `ldap` section. Steps 1 and 5 and the constraints apply to both.

## Public surfaces

Server, from `@nocobase/app-plugin-auth-ldap/server`:

- The default export is the server plugin. It binds `authLdapServiceToken` and owns the settings, the connection-test permission and the permission sets of users LDAP creates.
- `ldap(runtime)` is the Better Auth plugin the application adds to `auth.plugins` in `server/config/auth.ts`, beside the application's `authenticators`: `defineAuthConfig({ defaults: (runtime) => ({ authenticators: { … }, plugins: [ldap(runtime)] }) })`. It reaches the LDAP service of the application `runtime` belongs to on every request; installed in another application it answers `404 LDAP_SIGN_IN_DISABLED` there. An application with the LDAP server plugin refuses to start, even with LDAP off, while any plugin with the id `ldap` in its `auth.plugins` is not an `ldap(runtime)` made with its own runtime. With `ldap.enabled` on, startup refuses an application whose authentication service serves no single `ldap(runtime)`, including an omitted `auth.plugins`; every configuration reload is held to the same checks and to the authorization plugin being there for permission sets.
- `defineLdapConfig(defaults?)` declares the `ldap` section with its environment variables (`LDAP_*`, `LDAP_BIND_PASSWORD` as a secret), validation and public fields (`enabled`, `label`, `labels.<locale>`, `directoryType`). Its settings apply on a configuration reload.
- `authLdapServiceToken` resolves `AuthLdapService`: `settings()`, `await view()` (the effective settings without the bind password, the configured permission sets with whether each exists, and the problems to fix), `await testConnection(username?)` (each step, and with a user name the user's groups and the permission sets each would give), `onBeforeSignIn(check)`, which runs before anything is written and may refuse the sign-in by throwing, and `onSignIn(listener)`, which reports completed sign-ins and cannot refuse them. Both listeners' registrations return a function that removes them.
- `LDAP_AUTHENTICATOR_TYPE` (`'ldap'`) and the type `LdapAuthenticatorEntry` describe an entry of `auth.authenticators`. `onBeforeSignIn()` and `onSignIn()` also run for authenticators, whose name is the `providerId`.
- `ldapDirectoryFactoryToken` substitutes the directory in tests; bind it before the application starts.

HTTP: `POST /api/auth/sign-in/ldap` for the `ldap` section and `POST /api/auth/sign-in/ldap/<name>` for each authenticator (`{ username, password, rememberMe? }`, Better Auth's rate limit for `/sign-in/*`; the response sets the session cookie and never carries the session token), `GET /api/authLdap/settings` behind the `authentication.settings` `read` permission, and `POST /api/authLdap/connection/test` behind its own `authLdap.directory` `testConnection` permission, a few tests a minute per person, audited. Both administrator routes are ejectable (`authLdapGetSettings`, `authLdapTestConnection`), and so is the page (`ldapSettings`).

Client, from `@nocobase/app-plugin-auth-ldap/client`: the default export registers the read-only details page `/settings/authentication/ldap`, which hides the connection test without its permission; `useLdapSignInMethod()` returns `{ available, label, usernameLabel, usernamePlaceholder }` (use `usernameLabel` for the user name field: it takes a directory user name, not a local user name or email; `usernamePlaceholder` follows `ldap.directoryType`: for Active Directory's default filter `name`, the stored user principal name `name@domain` or `DOMAIN\name`, for OpenLDAP's the `uid`); `useLdapLogin()` returns `{ submit, isPending, error }` like the authentication plugin's `usePasswordLogin()`.

## Workflow

1. Ask for the directory before writing configuration: Active Directory or OpenLDAP, server host names, LDAPS (636) or StartTLS (389), the CA certificate, the service account's DN, the user search base, whether first sign-in may create users, and which groups give which permission sets. Never invent a CA, a DN or a password.
2. `pnpm nocobase plugin register auth-ldap`, which also declares the `ldap` section in `server/config/ldap.ts` and `server/config/index.ts`; add `ldap(runtime)` to `auth.plugins` in `server/config/auth.ts` (turn its `defaults` into a function of `runtime` when it is an object).
3. Put non-secret settings in `config.yml` under `ldap`, including the tab's name: `label`, one name such as `Contoso AD` or `OpenLDAP`, and/or `labels`, one per locale (`{ en-US: Contoso AD, zh-CN: Contoso AD 登录 }`; shown for the person's locale, else the same language in another region except across Chinese scripts, else `label`, else `en-US`); without them the tab is the translated "LDAP". Never call it after a cloud sign-in such as Google or Microsoft, which people expect to redirect (use `genericOAuth()` OIDC for Google Workspace or Entra ID). Put the bind password in `LDAP_BIND_PASSWORD`. A directory that demands a client certificate (mutual TLS, such as Google Workspace Secure LDAP) takes `tls.cert` and `tls.key`, the key through `LDAP_TLS_KEY` (and `LDAP_TLS_PASSPHRASE` for an encrypted one); never put the key in `config.yml` or the repository. The README's Google Workspace section is documented, not tested against a real tenant: confirm with the connection test. Use `ldaps://` or `startTls: true`; plain `ldap://` is refused unless `allowInsecureTransport` is on, which is only for a test directory. Keep `enabled: false` until the connection test passes. `pnpm nocobase config check` validates the section.
4. Add the method to `client/pages/auth/login.tsx`: one more entry in the list passed to `useAuthenticatorSignInMethods()` (never appended to its result, which would show an authenticator named `ldap` twice), shown only while `useLdapSignInMethod().available`, whose form submits `{ username, password }` to `useLdapLogin().submit` and shows `error.message`. Reuse the page's own password form rather than writing a new one; keep its labels in the application's locales. Then add `'ldap'` to `signInMethods` in `authentication({ signInMethods })` in `client/plugins.ts`, so System settings › Authentication lists the tab under "Sign-in page contents" by its configured name instead of marking it "enabled, but your sign-in page doesn’t show it".
5. Prefer the default group lookups, or a group search filter on the member's DN (`{{dn}}`); a custom filter is authorization policy, and `{{username}}` in it is the directory's own user name attribute of the signed-in entry. For group mappings, create the permission sets first (the authorization plugin must be registered; a set that does not exist shows as an error on the details page, fails the connection test and refuses the sign-ins of users who would get it), then list `groups.mappings` entries by full group DN. Map by group name only after turning on `groups.matchByName`, knowing that a name matches that group in every organizational unit. Turn on `groups.nested` only for Active Directory.
6. Anything else a sign-in should do goes in an application service provider's `boot()`: refusals in `onBeforeSignIn()`, follow-up work such as filling an organization model from `directoryUser.groups` in `onSignIn()`; release the listeners on shutdown.

## Constraints

- Users are linked by `account.providerId` (`ldap`) and the directory's stable identifier (`objectGUID` or `entryUUID`; no other attribute is accepted). Do not change `attributes.id` or `providerId` once people have signed in; a different directory takes a different `providerId`, and it may not be one another sign-in method uses (`credential`, a social, `genericOAuth()` or `sso()` provider).
- `users.linkExistingBy` hands an existing account to whoever controls that attribute in the directory. Enable it only when the product owner agrees, and never by default. It needs the username the directory returns (never the typed name), refuses matches that name different users, and leaves the existing account's email alone unless `users.syncEmail` is on.
- Do not set `allowInsecureTransport` outside a test directory: the user's password crosses that connection.
- Every refusal by the directory is the same `401 INVALID_USERNAME_OR_PASSWORD`. Do not add messages that tell whether a user exists; the `auth-ldap` server log has the reason.
- Signing in never creates, changes or disables anybody else, and nothing runs on a schedule. To bring in people who have not signed in yet, use user sync, described below.

## Sync users and departments

1. `pnpm nocobase plugin register user-sync`, and `department` as well when departments are wanted. The LDAP plugin then registers the source type `ldap` by itself; without user sync it does nothing and needs no change.
2. On System settings › User sync, an administrator adds a source of the type LDAP / Active Directory. Prefer linking it to the LDAP authenticator people sign in with: both use the same external ID, so nobody gets a second account. An `ldap` section with `ldap(runtime)` cannot be linked; move it to an authenticator first, or give the source a connection of its own.
3. Ask which part of the directory to read (base DN) and which entries are users (user filter). Organizational units become departments. More than 10,000 users or 2,500 departments need several sources.
4. The first sync writes nothing before the administrator confirms the preview. Do not confirm it for them.

A directory with child domains needs a source for each domain: referrals are never followed. The README's "Sync users and departments" section lists what is read and what stops a sync.

## Verification

- The connection test on System settings › Authentication › LDAP / Active Directory passes with a real user name, and its response holds no bind password.
- A directory user signs in through the sign-in page; a second sign-in reuses the same NocoBase user; a wrong password, an unknown user and a disabled account get the same message.
- With mappings, a member of a mapped group holds its permission set after signing in, and loses it after leaving the group and signing in again.
- `pnpm --filter <app> test`, `lint`, `typecheck` and `build` pass. The plugin's own suites against real servers run with `pnpm --filter @nocobase/app-plugin-auth-ldap test:integration` in the source repository.
