# Adding sign-in methods

The plugin is Better Auth with NocoBase storage. Adding a sign-in method is
therefore mostly Better Auth configuration placed in the application, plus
whatever schema, UI, and tests that method needs.

## Choose the mechanism first

| The identity source is                                                                       | Use                                                                                                                                             |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat or LINE                     | A `type: social` entry of [`auth.authenticators`](authenticators.md)                                                                            |
| Any standard OAuth 2.0 or OIDC server                                                        | A `type: oidc` entry of [`auth.authenticators`](authenticators.md)                                                                              |
| Feishu, DingTalk, WeCom, or another OAuth 2.0 platform with requests or user info of its own | [An authenticator type of the application's own](authenticators.md#provide-a-type-from-the-application), configured under `auth.authenticators` |
| A second step after the password                                                             | The `two-factor` authenticator ([two-factor authentication](authenticators.md#two-factor-authentication))                                       |
| Passkeys (Touch ID, Windows Hello, security keys)                                            | The NocoBase passkey plugin (`nocobase-app-plugin-auth-passkey`), preinstalled in the template                                                  |
| Magic link, email OTP, ...                                                                   | The matching official Better Auth plugin                                                                                                        |
| An LDAP directory or Microsoft Active Directory                                              | The `ldap` authenticators of the NocoBase LDAP plugin (`nocobase-app-plugin-auth-ldap`)                                                         |
| CLI or device login through the browser                                                      | The `device-authorization` and `bearer` authenticators ([Better Auth plugins](better-auth-plugins.md#device-login-for-a-cli))                   |
| Long-lived credentials for scripts and integrations                                          | The NocoBase API Keys plugin (`nocobase-app-plugin-api-keys`)                                                                                   |
| A signed-in user calling an ordinary business API                                            | Not authentication: a route with `auth.required()`                                                                                              |
| A proprietary ticket, signature, or enterprise protocol                                      | [A custom Better Auth plugin](custom-better-auth-plugin.md)                                                                                     |

Work down the table and stop at the first row that fits. Confirm against the
installed Better Auth version, not from memory: read the version in the
application's lockfile and that version's documentation for the provider or
plugin. Custom code is the last resort because it re-implements security
handling the upstream options already have.

## Settle the requirement before coding

Write these down, and ask when the request does not say:

```text
Sign-in method:
Protocol or identity platform:
How sign-in starts and how the user returns:
Stable external user id (issuer + subject):
Create a user on first sign-in?  yes / no
Link to an existing user?       never / by verified email, confirmed by product
New tables or fields:
Environment variables:
Production callback URL:
Sign out the identity platform too?
```

The stable id is the item that matters most. OAuth and OIDC give an issuer and
a subject; an enterprise protocol has to provide an equivalent. An email is
for display and contact, not for identity, and merging accounts on it is an
account-takeover risk that only a product owner may accept.

## Implementation order

### 1. Configuration and secrets

For an authenticator, map the secret with `env` as [authenticators](authenticators.md#configure) shows and skip step 2's code: a missing setting leaves out that entry alone, and System settings › Authentication shows why. Add the entry to `authenticators` in `defaults` and keep the ones already there. The rest of this step and step 2 are for a provider or plugin configured in code.

Read the provider's settings in `server/config/auth.ts` or a sibling file the
config imports, and fail fast when a required value is missing:

```ts
const clientId = process.env.ACME_CLIENT_ID;
const clientSecret = process.env.ACME_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  throw new Error('ACME_CLIENT_ID and ACME_CLIENT_SECRET are required.');
}
```

Map environment variables in `env` of the section's `defineAuthConfig` (from `@nocobase/app-plugin-authentication/server`), relative to the section, and check them with `pnpm nocobase config env`. Secrets never enter `client/` or a Vite environment variable.

### 2. Register the provider or plugin

A new sign-in provider belongs under `authenticators`. Use this step for a Better Auth plugin no authenticator type covers, and to maintain the `genericOAuth()` and `socialProviders` an application already has.

```ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { genericOAuth } from 'better-auth/plugins';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  defaults: {
    // Keep the application's `authenticators` here.
    plugins: [
      genericOAuth({
        config: [
          { providerId: 'acme', clientId, clientSecret, discoveryUrl: '...' },
        ],
      }),
    ],
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID!,
        clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
  },
});

export default auth;
```

Keep the application's `authenticators` and whatever `plugins` already holds. An entry in code wins over an authenticator with the same id, and `username` needs no entry in code: the plugin adds it unless an authenticator turns it off. A provider that is configured without a required setting, such as a client id or secret that came from an unset environment variable, or a `genericOAuth()` entry without `discoveryUrl` or `authorizationUrl`, is reported on System settings › Authentication as incomplete, named with the settings it lacks (`incompleteProviders` in `GET /api/authentication/settings`); fail fast as in step 1 so it never starts that way. Keep `defineAuthConfig` rather than a plain `defineAppConfig`: it adds the plugin's validation, environment mappings and the public fields the sign-in pages read, and `defaults` may also be a function of the runtime. Every endpoint the provider or plugin adds is served under `/api/auth/*` at once; do not write a Hono route for it.

Add a client counterpart to `client/config/auth.ts` only when the plugin has one, so the browser client gains its typed methods. `socialProviders` and `genericOAuth()` have none: in Better Auth 1.7.21 `genericOAuth()` registers each provider as a social provider served by the core `/sign-in/social` and `/callback/:id` endpoints, so the browser starts it with `client.signIn.social({ provider })` and needs no client plugin.

### 3. Schema

`social` and `oidc` authenticators, `socialProviders` and `genericOAuth` use the existing `account` table: `providerId` is the provider, `accountId` the external subject, `userId` the NocoBase user. Nothing to migrate.

Every other Better Auth plugin has to be checked before it is enabled, because configuring it changes nothing in the database. [Enabling an official Better Auth plugin](better-auth-plugins.md#schema) says how to find its schema in the installed version and write the one application migration it needs.

### 4. Client entry

A page that uses `useAuthenticatorSignInButtons()` already shows every authenticator with a button, and accounts are matched without `account.accountLinking`: leave `client/plugins.ts` and `client/config/auth.ts` as they are and skip to the tests. The rest of this step and step 5 are for a provider configured in code or a page with fixed buttons.

Social and generic OAuth providers start from the client the same way, through `client.signIn.social` with the provider id:

Import `resolveAppUrl` from `@nocobase/app-client` for these application callback URLs so they follow the runtime mount path. `resolveAssetUrl` from the same package is for static files shipped in the client build, such as provider logos; it may point at a CDN and must not be used for sign-in endpoints or callbacks.

```ts
const { client } = useAuthentication();
await client.signIn.social({
  provider: 'github',
  callbackURL: resolveAppUrl('/'),
});
// An `oidc` authenticator by its name, or a genericOAuth() provider by its providerId.
await client.signIn.social({
  provider: 'acme',
  callbackURL: resolveAppUrl('/'),
});
```

Put the call in `client/auth/<provider>/` and have an `AuthSsoButtons`
provider entry invoke it; the [client reference](client-session-and-pages.md)
shows the page composition. After the redirect returns, the
`AuthenticationProvider` reads the session on mount, so nothing else needs to
be stored in the browser.

A method that finishes inside the application, such as a ticket exchange,
calls its endpoint and then `refresh()`; it does not replace the session with
the provider's profile, because the server may have mapped, bound, or refused
the account.

### 5. UI and callback

Add the button, tab, or form to the login page. If the provider needs a
dedicated return URL, add one application route for it; otherwise reuse the
existing pages. Handle pending state, user cancellation, provider errors,
double clicks, duplicate callbacks, and the redirect after success.

Register the production callback URL on both sides. Better Auth builds
callback URLs from `app.publicOrigin` and the application's public base path,
so a sub-path deployment needs both set.

## Tests to write

Use a fake provider or a mocked transport; never a real account.

- First sign-in creates the user and the binding; second sign-in reuses them.
- An invalid, expired, tampered, or already-used code, ticket, `state`, or
  `nonce` is rejected.
- Two concurrent first sign-ins produce one binding; the loser re-reads it.
- Sign-up disabled: an unknown subject is rejected.
- After sign-in a route behind `auth.required()` answers `200`; after
  sign-out the same cookie gets `401`.
- The application deployed under a sub-path keeps cookies and callbacks
  correct.
- Any added migration runs `up` and `down`.

## Security checks

Say which of these apply and confirm each that does:

- Callback URL, issuer, audience, and `state`/`nonce` are validated.
- A one-time credential is consumed atomically; shared storage is used when
  more than one instance runs.
- The endpoint is rate-limited.
- Logs contain no credential, ticket, token, or signature.
- No account is merged on an email the platform did not verify.
- Cookies are still issued by Better Auth.
- Secrets exist only on the server.

## Deliverables

Configuration, provider or plugin registration, migration if any, client
helper, UI or callback, tests, and the list of environment variables and
callback URLs the deployer must supply. State explicitly when an item is not
needed and why.
