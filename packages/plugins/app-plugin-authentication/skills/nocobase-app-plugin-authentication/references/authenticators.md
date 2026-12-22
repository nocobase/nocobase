# Sign-in methods as configuration: `auth.authenticators`

`auth.authenticators` lists an application's ways to sign in by name, as plain data. Each entry has a `type`, an `enabled` switch that is on unless set to `false`, and the type's own fields. It is the place to turn a sign-in method on or off, or to add a social or OIDC provider, because a change applies without a restart: the plugin compiles the enabled entries into one set of Better Auth options and rebuilds Better Auth, on every running instance that shares the configuration store. Signed-in sessions stay.

`plugins` and `socialProviders` in `server/config/auth.ts` keep working beside it, and are still the way to install a Better Auth plugin no authenticator type covers. A change there needs a restart.

## Configure

```ts
// server/config/auth.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { envString } from '@nocobase/app-server/config';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  env: {
    AUTH_OKTA_CLIENT_SECRET: envString('authenticators.okta.clientSecret'),
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      okta: {
        type: 'oidc',
        discoveryUrl:
          'https://example.okta.com/.well-known/openid-configuration',
        clientId: 'the-client-id',
        signUp: 'existing',
      },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
  },
});

export default auth;
```

The same entries can come from `config.yml` or the configuration store, which merge with the defaults field by field:

```bash
pnpm nocobase config set auth.authenticators.device.enabled=false --target store
pnpm nocobase config check
```

Creating an entry in the store writes the whole object, with `config set --json-value 'auth.authenticators.<name>={"type":"social",…}'`; afterwards its fields are written one by one. A name is up to 32 lowercase letters, digits and hyphens, starts with a letter, and is not `credential`. A `clientSecret` is declared secret, so it is masked when read and is never sent to the browser; no part of `authenticators` may be listed in `public`.

| `type`                 | Several entries              | Fields                                                                                                                                                                         |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `username`             | no                           | `displayUsername` (`false`)                                                                                                                                                    |
| `device-authorization` | no                           | `verificationUri` (`/device`, below the application's base path), `expiresIn` (`10m`), `interval` (`5s`), `clientIds` (`[nocobase-cli]`)                                       |
| `bearer`               | no                           | none                                                                                                                                                                           |
| `social`               | yes, one for each `provider` | `provider` (github, google, microsoft, apple, gitlab, discord, slack, wechat or line), `clientId`, `clientSecret`, `tenantId` (microsoft), `signUp`                            |
| `oidc`                 | yes                          | `discoveryUrl`, or `authorizationUrl` and `tokenUrl`, with an optional `userInfoUrl`; `clientId`, `clientSecret`, `scopes` (`openid profile email`), `pkce` (`true`), `signUp` |
| `api-key`              | no                           | none; provided by `@nocobase/app-plugin-api-keys`                                                                                                                              |

`signUp: create`, the default, creates a user for an unknown account; `signUp: existing` refuses it.

The name of an `oidc` entry is its Better Auth provider id. It is stored in the `account` table and is part of the callback URL, `<app.publicOrigin><base path>/api/auth/callback/<name>`, so renaming an entry detaches the accounts linked to it. A `social` entry uses its `provider` instead of its name.

## What wins

- **Code before configuration.** A Better Auth plugin in `plugins`, a provider in `socialProviders`, or a `genericOAuth()` provider in code replaces the managed one with the same id. The rest stay managed, and all OAuth providers share one `genericOAuth()` plugin.
- **`username` is on by default.** An application that says nothing about it still gets `username()`. An entry with `type: username` and `enabled: false` turns it off, unless code installs the plugin. Usernames already stored are kept.
- **One bad entry never stops the others.** An entry with a missing setting, an unknown type or a conflict is left out and logged by name, and the application starts. `pnpm nocobase config check` reports it as an error, except an unknown type, and saving a new invalid value is refused. Of two entries that conflict, the first stays active.
- **A silent identity provider does not hold up sign-in.** An `oidc` entry's discovery document is read on the first request that needs it, not at startup.

An authenticator changes no database. `device-authorization` needs the application's `deviceCode` table ([Better Auth plugins](better-auth-plugins.md#device-login-for-a-cli)) and `api-key` the API keys plugin's migration.

## The browser side

Each registered type adds its own Better Auth client plugin, so `client/config/auth.ts` can be empty. It accepts `plugins`, which win over a type's plugin with the same id, and `authenticators`, the browser-side options of a type: `{ username: { type: 'username', enabled: false } }` leaves a type's client plugin out. An authenticator turned off on the server keeps its client plugin, so turning it on again needs no new browser build.

Turning on a provider does not draw its button: the application's sign-in page does that and calls `client.signIn.social({ provider: '<name>' })`; see [adding sign-in methods](adding-sign-in-methods.md#4-client-entry).

## Provide a type from a plugin

A plugin adds a type in two places. The configuration variant declares the entry's fields, and is loaded with the configuration; the type turns an entry into Better Auth options, and is registered at boot. Plugin order does not matter.

```ts
// server/plugin.ts
import { defineAuthenticatorVariant } from '@nocobase/app-plugin-authentication/server';

export default defineServerPlugin({
  // ...
  requiredConfigSections: ['auth'],
  configVariants: [
    defineAuthenticatorVariant({
      type: 'acme',
      multiple: true,
      fields: {
        clientId: { type: 'string', required: true, writable: true },
        clientSecret: {
          type: 'string',
          required: true,
          secret: true,
          writable: true,
        },
      },
    }),
  ],
});
```

```ts
// In boot() of a server service provider
import { authenticatorTypesToken } from '@nocobase/app-plugin-authentication/server';

this.release = container.resolve(authenticatorTypesToken).register<AcmeEntry>({
  type: 'acme',
  multiple: true,
  identityFields: ['clientId'],
  build: (entry, { name }) => ({
    oauth: {
      providerId: name,
      clientId: entry.clientId,
      clientSecret: entry.clientSecret,
      authorizationUrl: 'https://id.acme.example/authorize',
      tokenUrl: 'https://id.acme.example/token',
      userInfoUrl: 'https://id.acme.example/userinfo',
    },
  }),
});
```

- `build()` returns any of `plugins` (Better Auth plugins), `oauth` (one provider of the shared `genericOAuth()`; never create that plugin yourself) and `social` (`{ id, options }`). It is synchronous, runs again on every rebuild and must not open a connection. Throw a plain sentence to refuse the entry.
- `multiple` and `validateAll(entries)` limit how entries of one type combine. Pass the same values to `defineAuthenticatorVariant()`, so that `config check` and the running application agree.
- A Better Auth plugin that keeps state in memory should be created once and returned from every `build()`.
- `register()` returns a function that removes the type; call it in `shutdown()`.
- In the browser, resolve `clientAuthenticatorTypesToken` from `@nocobase/app-plugin-authentication/client` in `boot()` and register `{ type: 'acme', clientPlugin: () => acmeClient() }`, only when the type has a Better Auth client plugin. Register it before the application resolves its authentication client, which is created on first use.
- The other members of both type definitions (`fields`, `callbackHints`, `test`, `signInForm`, `inApp`, `settingsForm` and the like) are declared for the settings and sign-in pages, which do not read them yet.
