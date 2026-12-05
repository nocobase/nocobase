---
name: nocobase-app-plugin-auth-ldap
description: >-
  Add LDAP or Microsoft Active Directory sign-in to a NocoBase 3 application with
  @nocobase/app-plugin-auth-ldap: register the plugin, declare its `ldap`
  configuration section, offer the "directory account" method on the sign-in
  page, map directory groups to permission sets, and react to LDAP sign-ins from
  application code (域账号登录、AD 登录、LDAP 认证). Not for OAuth, OIDC or SAML
  single sign-on (use the authentication Skill's sign-in methods), and not for
  synchronizing a whole directory into the application, which this plugin does not do.
metadata:
  short-description: LDAP / Active Directory sign-in
  domain-owner: '@nocobase/app-plugin-auth-ldap'
---

# LDAP / Active Directory sign-in

The plugin's README (`node_modules/@nocobase/app-plugin-auth-ldap/README.md`) is the reference for every setting, the Active Directory and OpenLDAP examples and troubleshooting. This Skill is the order of work and what to verify.

## Public surfaces

Server, from `@nocobase/app-plugin-auth-ldap/server`:

- The default export is the server plugin. It binds `authLdapServiceToken` and adds a Better Auth plugin with the id `ldap` to the application's `auth.plugins` at registration; the application never lists it in `server/config/auth.ts`, and a second plugin with the id `ldap` there fails startup.
- `defineLdapConfig(defaults?)` declares the `ldap` section with its environment variables (`LDAP_*`, `LDAP_BIND_PASSWORD` as a secret), validation and public fields (`enabled`, `label`).
- `authLdapServiceToken` resolves `AuthLdapService`: `settings()`, `view()` (without the bind password), `testConnection(username?)` and `onSignIn(listener)`, which returns a function that removes the listener.
- `ldapDirectoryFactoryToken` substitutes the directory in tests; bind it before the application starts.

HTTP: `POST /api/auth/sign-in/ldap` (`{ username, password, rememberMe? }`, Better Auth's rate limit for `/sign-in/*`), `GET /api/authLdap/settings` and `POST /api/authLdap/connection/test`, the last two behind the `authentication.settings` settings item's `read` action.

Client, from `@nocobase/app-plugin-auth-ldap/client`: the default export registers the read-only details page `/settings/authentication/ldap`; `useLdapSignInMethod()` returns `{ available, label }`; `useLdapLogin()` returns `{ submit, isPending, error }` like the authentication plugin's `usePasswordLogin()`.

## Workflow

1. Ask for the directory before writing configuration: Active Directory or OpenLDAP, server host names, LDAPS (636) or StartTLS (389), the CA certificate, the service account's DN, the user search base, whether first sign-in may create users, and which groups give which permission sets. Never invent a CA, a DN or a password.
2. `pnpm nocobase plugin register auth-ldap`, then add `ldap: defineLdapConfig()` to `defaultAppConfigs` in `server/config/index.ts`.
3. Put non-secret settings in `config.yml` under `ldap`, and the bind password in `LDAP_BIND_PASSWORD`. Keep `enabled: false` until the connection test passes. `pnpm nocobase config check` validates the section.
4. Add the method to `client/pages/auth/login.tsx`: one more `methods` entry, shown only while `useLdapSignInMethod().available`, whose form submits `{ username, password }` to `useLdapLogin().submit` and shows `error.message`. Reuse the page's own password form rather than writing a new one; keep its labels in the application's locales.
5. For group mappings, create the permission sets first (they must exist), then list `groups.mappings` entries by group DN or group name. Turn on `groups.nested` only for Active Directory.
6. Anything else a sign-in should do, such as filling an organization model from `directoryUser.groups`, goes in an application service provider's `boot()` through `onSignIn()`; release the listener on shutdown.

## Constraints

- Users are linked by `account.providerId` (`ldap`) and the directory's stable identifier (`objectGUID`, `entryUUID`). Do not change `attributes.id` or `providerId` once people have signed in.
- `users.linkExistingBy` hands an existing account to whoever controls that attribute in the directory. Enable it only when the product owner agrees, and never by default.
- Do not turn off `tls.rejectUnauthorized` or use plain `ldap://` without `startTls` outside diagnosis: the user's password crosses that connection.
- Every refusal by the directory is the same `401 INVALID_USERNAME_OR_PASSWORD`. Do not add messages that tell whether a user exists; the `auth-ldap` server log has the reason.
- The plugin does not synchronize the directory: users who never sign in are not created or disabled, and nothing runs on a schedule.

## Verification

- The connection test on System settings › Authentication › LDAP / Active Directory passes with a real user name, and its response holds no bind password.
- A directory user signs in through the sign-in page; a second sign-in reuses the same NocoBase user; a wrong password, an unknown user and a disabled account get the same message.
- With mappings, a member of a mapped group holds its permission set after signing in, and loses it after leaving the group and signing in again.
- `pnpm --filter <app> test`, `lint`, `typecheck` and `build` pass. The plugin's own suites against real servers run with `pnpm --filter @nocobase/app-plugin-auth-ldap test:integration` in the source repository.
