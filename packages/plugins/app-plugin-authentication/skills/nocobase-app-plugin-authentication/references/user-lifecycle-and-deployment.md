# User lifecycle and deployment

## Account state from server code

`userAdministrationServiceToken` is the plugin's administration contract. The
Users plugin builds its page and API on it; application code that needs the
same operations, such as an onboarding job or a compliance workflow, resolves
it too.

```ts
import {
  userAdministrationServiceToken,
  UserAdministrationError,
} from '@nocobase/app-plugin-authentication';

const users = app.container.resolve(userAdministrationServiceToken);
await users.disable(userId);
```

| Method                                                                          | Effect                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `list({ page, pageSize, search, status, userIds, kind, sort, order }, policy?)` | Paged `{ items, total, page, pageSize }`; `pageSize` defaults to 20 and caps at 100; `status` is `'enabled'` or `'disabled'`; `kind` is `'person'` (default), `'service'` or `'all'`; `sort` is `name`, `email` or `createdAt` (default, newest first) |
| `get(userId, policy?, kind?)`                                                   | One user or `undefined`                                                                                                                                                                                                                                |
| `create({ name, email, username?, password })`                                  | Creates a person and a credential account; email and username are normalized to lower case and the username is checked against the `username()` plugin's rules                                                                                         |
| `createServiceAccount({ name, description? })`                                  | Creates a service account (see [below](#service-accounts))                                                                                                                                                                                             |
| `updateServiceAccount(userId, { name?, description? })`                         | Renames a service account or changes its description; `USER_NOT_FOUND` for a person                                                                                                                                                                    |
| `update(userId, { name?, email?, username? })`                                  | People only; `username: null` clears it; a changed email becomes unverified                                                                                                                                                                            |
| `disable(userId, kind?)`                                                        | Sets `disabledAt`, deletes every session and pending reset link, disconnects realtime; sign-in returns `403 ACCOUNT_DISABLED`                                                                                                                          |
| `enable(userId, kind?)`                                                         | Clears `disabledAt`; the user signs in again, old sessions stay gone                                                                                                                                                                                   |
| `resetPassword(userId, password)`                                               | Rehashes (or adds a credential account), revokes sessions and invalidates reset links sent before; refused for a service account                                                                                                                       |
| `passwordPolicy()`                                                              | `{ minLength, maxLength }` that `create` and `resetPassword` accept, for a form to state them; optional on the interface                                                                                                                               |
| `revokeSessions(userId, kind?)`                                                 | Deletes sessions and disconnects realtime without changing state                                                                                                                                                                                       |
| `remove(userId, actorId, locale?)`, `removeMany(userIds, actorId, locale?)`     | Soft-deletes accounts (see [joining account removal](#joining-account-removal))                                                                                                                                                                        |
| `findPeopleByIds`, `historicalPersonNames`, `listPeople`, `countPeople`         | Trusted directory reads (see [reading a person directory](#reading-a-person-directory))                                                                                                                                                                |
| `withConnection(connection)`                                                    | Binds every operation to a caller-owned transaction                                                                                                                                                                                                    |

Errors are `UserAdministrationError` with a `code` of `USER_NOT_FOUND`, `USER_EMAIL_CONFLICT`, `USER_USERNAME_CONFLICT`, `USER_IDENTITY_CONFLICT`, `INVALID_USERNAME`, `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`, or `SERVICE_ACCOUNT_NO_PASSWORD`. `INVALID_USERNAME` comes from `create` and `update` when the username breaks the length limits (3 to 30 characters by default) or the validator (letters, digits, underscores and dots by default) of the application's `username()` plugin, checked before Better Auth's own hooks would fail; the Users plugin answers it with `400` and a field violation on `username`. `SERVICE_ACCOUNT_NO_PASSWORD` comes from `resetPassword` on a service account. Map the codes to stable HTTP responses; do not surface database errors. A batch removal that includes the caller's own account throws a `TypeError` instead.

Use `withConnection` when a user change must commit with other rows, for
example creating a user together with its role assignment. The Users plugin's
role scope registry is the place to hook application roles into that flow;
read `nocobase-app-plugin-users` for it.

The service does not send email. Compose a notification yourself after `resetPassword` when the flow needs one.

## Service accounts

A user's `kind` is `person` or `service`. A service account (an application may show it as an API key's own identity) never signs in: every session it would get is refused with `SERVICE_ACCOUNT_NO_LOGIN` (password, magic link, one-time code, social or OIDC provider), it never gets a password or a linked provider, and its reset link is never sent. It acts only through API keys issued to it. Create one with `userAdministration.createServiceAccount({ name, description })`; it gets an unroutable `@service.invalid` address. `userAdministration.list()` lists people unless `kind: 'service'` or `'all'` is asked for, and `isServiceAccount(user)` tells one apart in code. Disabling or deleting it stops its keys at once, because `Auth.getSession()` re-reads the account on every request.

## Reading a person directory

Resolve `userAdministrationServiceToken` in trusted server code. Authorize the caller for the specific directory, membership or history operation first. For a scoped Users page continue to pass its repository policy to `list` or `get`. The following service methods neither apply that policy nor grant browser access. They have no HTTP routes.

- `findPeopleByIds(ids)` returns `{ id, name, username?, email }` for current people in first-requested order. Disabled people remain visible. Missing IDs, duplicate occurrences, deleted people and service accounts are omitted. Empty input performs no query.
- `historicalPersonNames(ids)` returns only `{ id, name }` for people and service accounts, including soft-deleted accounts. This lets history identify actors that used a system key. Use IDs from a history record the caller may read. The name is the one retained on the account, without reconstructing earlier renames. Never use this method for a picker or to validate a membership.
- `listPeople({ excludeUserIds, search, page, pageSize })` returns `{ items, total, page, pageSize }` for current people with the same fields as `findPeopleByIds`. It excludes the supplied IDs, matches literal text in name, username or email case-insensitively, and orders by name then ID ascending before paging. The first page is 1, the default size is 20 and the maximum is 100. The total covers every match even on an empty page.
- `countPeople({ excludeUserIds, search })` returns the matching count without fetching profiles. All filters are optional. The service makes no assumption about what constitutes an assignment.

```ts
const users = app.container.resolve(userAdministrationServiceToken);
const people = await users.findPeopleByIds(memberIds);
const unassigned = await users.listPeople({
  excludeUserIds: assignedIds,
  page,
  search,
});
// When only the badge needs refreshing:
const total = await users.countPeople({ excludeUserIds: assignedIds });
```

ID reads use at most 900 IDs per query and skip counts. Large exclusions use one bound JSON array on SQLite and one bound text array on PostgreSQL. MySQL uses bound IDs up to 20,000. When other drivers exceed 900 IDs or MySQL exceeds 20,000, the service filters a projection of matching IDs in memory and reads only the requested page of profiles. That fallback needs memory proportional to the candidate and exclusion sets. Supply canonical IDs from the account service.

## Joining account removal

`remove(userId, actorId, locale?)` and `removeMany(userIds, actorId, locale?)` are trusted soft-delete operations. Authorize all targets before calling them. Keep the Users management service for interactive deletion so its role, target and permission checks run. A batch refuses self-deletion and locks all distinct target accounts in ID order before running the first hook. Missing accounts are ignored. An already deleted account can have credentials and sessions cleaned up again without running hooks again.

Register a handler once during the consuming provider's boot. In this example the consumer supplies `memberships.endAll` and writes its changes through the supplied transaction connection.

```ts
import {
  beforeUserRemovalToken,
  type UserRemovalHook,
} from '@nocobase/app-plugin-authentication';

const hooks = app.container.resolve(beforeUserRemovalToken);
const endMemberships: UserRemovalHook = async ({
  connection,
  user,
  actorId,
  locale,
}) => {
  if (user.kind !== 'person') return;
  await memberships.endAll(connection, {
    userId: user.id,
    name: user.name,
    actorId,
    locale,
  });
};
hooks.add(endMemberships);
// On shutdown or when disabling the integration, call hooks.delete(endMemberships).
```

Hooks run sequentially before each live account is marked deleted. Treat the locale as optional. Use `users.withConnection(connection)` for related reads. Propagate failures to roll back the entire batch, including previous hook writes. When a caller already supplied a transaction, deletion uses a savepoint. Queue external effects with `connection.afterCommit` and never retain the transaction connection. Restoring a user does not run these handlers. Direct database writes bypass this service.

## Extending the user record

Better Auth's `user.additionalFields` in `server/config/auth.ts` declares
extra columns on `user`, with `input: false` for fields the user may not set
at sign-up. The declaration alone changes nothing: add an application
migration that alters the `user` collection with the same column, and a
`down` that drops it. The plugin already injects `disabledAt`; do not declare
it again.

Prefer an application-owned profile collection keyed by `userId` for anything
beyond a couple of scalar fields. It keeps the authentication tables stable
across plugin upgrades and lets the profile carry its own authorization
rules.

## Hooks

`databaseHooks` in `server/config/auth.ts` runs before or after Better Auth
writes a user, session, account, or verification. Typical uses are stamping
an application field on `user.create.before`, or refusing sign-up for a
domain. The plugin wraps `session.create.before` with the disabled-account
check and still calls the application's hook first; returning `false` from
it blocks the session as usual.

Keep hooks free of external calls that can fail slowly; sign-in waits on
them. Anything that can be done afterwards belongs in a job or a workflow.

## Email verification and password reset

The password-reset pages ship in the template, and the plugin sends the reset email itself through the application's `mailers`; no notification or mailbox plugin is involved. Declare a mailer with `defineMailersConfig` (from `@nocobase/app-server/mailers/config`), optionally select one with `auth.passwordReset.mailer` (otherwise `mailers.default`), set `app.publicOrigin`, and set `auth.passwordReset.enabled: true`:

```yaml
app:
  publicOrigin: https://app.example.com
auth:
  passwordReset:
    enabled: true
    mailer: system # optional; any mailer name, defaults to mailers.default
```

The sender is chosen again for each email, so a mailer added or changed at runtime is used without a restart. `auth.passwordReset.template` replaces the default English and Chinese message. While `emailAndPassword.requireEmailVerification` is on and the code sets no `emailVerification.sendVerificationEmail`, the plugin sends the verification email through the same mailer. Inline `auth.email` and the deprecated `auth.passwordReset.emailChannel` remain only for older applications; [authentication email](authentication-email.md) has the precedence, the environment variables and the migration.

While verification is required, these accounts get the email without a step of their own:

- **Sign-up** sends it, as before.
- **Sign-in with the right password** to an unverified account sends it again, by email address or username (`emailVerification.sendOnSignIn`, on unless the code sets it to `false`). This covers accounts created by an invitation, accounts from before verification was required and a changed email address. The `403` `EMAIL_NOT_VERIFIED` body then carries `verificationEmailSent: true`; it is absent when nothing was sent, such as for a `.invalid` placeholder address or a disabled account.
- **`POST /api/users`** sends it once the account is committed. Server code that creates accounts itself calls `auth.sendVerificationEmail(userId, { locale })` after its transaction commits; it does nothing when verification is not required and never rejects.

The links of the last two lead to `/login`, which says so when a link is invalid or has expired. `POST /api/auth/send-verification-email` sends another one and answers the same whether or not the address has an account.

A custom sender in `server/config/auth.ts` takes precedence and is the exception, for an application that must send through its own service:

```ts
emailAndPassword: {
  enabled: true,
  sendResetPassword: async ({ user, url }) => { /* ... */ },
},
emailVerification: {
  sendOnSignUp: true,
  sendVerificationEmail: async ({ user, url }) => { /* ... */ },
},
```

Explicit `auth.passwordReset.enabled: false` closes every reset endpoint, a custom sender included. The `url` first reaches Better Auth's token-bearing API reset endpoint, then redirects to the application's reset page. Rules that apply to any implementation:

- Respond the same whether or not the email exists.
- Keep the redirect on an allowlist that is the application's own origin.
- Let Better Auth own token expiry and single use; do not add a parallel
  token table.
- Do not expose the forgot-password link until the sender is configured and tested; the template shows it only while `usePasswordResetCapability()` returns `true`.

**Request-log limitation.** This feature does not change request-logging middleware. Better Auth default email links first visit a token-bearing API path before redirecting to the page; request path and message logs can record that token. Default logging output sanitizes token query values in Referer strings, but raw/custom outputs may retain them. Treat request logging and external access logs as a separate security boundary and resolve this risk before exposing the flow; existing mailer/authentication diagnostic safeguards do not protect these request records.

## Deployment

**Secret.** Better Auth's keys are derived from the application's
`secrets.keys` (`SECRETS_KEYS` in the environment), for the purpose
`@nocobase/app-plugin-authentication/better-auth`: identical on every
instance, never in source or in a browser build. An `auth.secret` beside
them is passed to Better Auth as its legacy secret, so data it encrypted
before still decrypts; `auth.secret` alone still works, and `auth.secrets`
set in `server/config/auth.ts` is used as written. With none of these the
application refuses to start, naming `secrets.keys`; a standalone start names
`pnpm nocobase config init`, which generates it. The plugin never invents a
secret: one made up at boot changes on every restart and silently invalidates
every session. Better Auth signs its session cookie with the current key, so
putting a new key first in `secrets.keys`, or adding `secrets.keys` beside an
existing `auth.secret`, signs every user out once.

**Public origin.** Set `app.publicOrigin` to the HTTPS address the browser
sees. Better Auth derives its base URL and callback URLs from it and from the
application's public base path; a container-internal address breaks OAuth
callbacks and cookie attributes. The reverse proxy must forward host,
protocol, and cookies.

**Business request CSRF.** `Auth.required()` and `Auth.optional()` reject cookie-bearing writes unless `Origin` (or, when absent, `Referer`) matches Better Auth's configured base origin or a trusted origin. Configure `app.publicOrigin` for deployed applications and add separate frontend origins through `auth.trustedOrigins`; without a trusted origin, browser writes fail closed with `403 PERMISSION_DENIED`, reason `INVALID_CSRF_ORIGIN`, in the standard error body. Cookie-free API key requests can proceed after authentication. A credential header does not exempt a request carrying cookies, including routes that skip session lookup.

**Cookies.** The default prefix combines the application name, its existing public/standalone port distinction, and a `__` suffix encoding the complete public mount path. Root and nested applications therefore use different names for all default authentication cookies, including cached sessions and OAuth state. The default cookie path is the normalized public mount path (`/` at the root). Explicit `advanced.cookiePrefix`, individual `advanced.cookies` names/attributes and `advanced.defaultCookieAttributes` keep their precedence; custom names must be unique across overlapping applications. Override attributes only with a reason: `secure` off is for local HTTP, `sameSite` affects OAuth returns, and widening `domain` shares cookies with subdomains. Paths on the same origin are not a security boundary against malicious applications.

**Cookie-name upgrades.** Adopting the scoped default names requires visitors to sign in again once. Old cookies and server records are not migrated or proactively deleted, so records expire normally and a rollback can recognize old logins again. Explicit names that stay unchanged do not reset solely because of the default-name change. The separate language-session cookie belongs to the application's copied `server/config/session.ts`: updating this plugin alone does not update it. Merge the updated session name/path and root handling in `server/config/app.ts` through the application upgrade Skill's `references/application-cookie-isolation.md` guide.

**Shared storage.** Better Auth's secondary storage (`createAuthStorage`) is attached only when the application's default cache provider is shared (`caching.describe().sharing === 'shared'`, such as Redis). With a local cache, sessions, one-time values and revocations stay in the database, so every instance sees the same ones. `session.storeSessionInDatabase: true` keeps sessions in the database beside a shared cache. A multi-instance deployment still needs a shared cache for rate-limit counters, which are otherwise counted per instance.

**Client addresses.** `Auth.handler` replaces the request's `advanced.ipAddress.ipAddressHeaders` (`x-forwarded-for` by default) with the one address resolved from the transport peer before Better Auth reads it, so its rate limits and a session's IP address use the real client. A forwarded address counts only behind `advanced.ipAddress.trustedProxies`, which must list IP addresses or CIDR ranges; anything else stops startup.

**Session cache.** With `session.cookieCache.enabled`, `Auth.getSession()` and `/api/auth/update-user` still read the stored session, so a revoked session cannot keep a cached cookie alive. OAuth tokens are encrypted at rest unless `account.encryptOAuthTokens: false`; tokens stored in plain text before remain readable.

**Logs.** Never log passwords, session tokens, verification values, tickets,
or OAuth tokens; log user ids, request ids, and outcomes. Return stable
authentication error codes, not adapter errors.
`databaseAdapter({ debugLogs: true })` is for controlled diagnosis only.

**Checklist before go-live.** Secret from secure configuration on every
instance; public origin is the real HTTPS address; cookie prefix, path,
`secure`, and `sameSite` verified under the deployed path; authentication
migrations applied; shared cache for more than one instance; sign-in,
sign-up, sign-out, session read, and password reset checked in a real
browser; anonymous requests refused by every protected route; logs and error
bodies free of credentials.
