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

Creating an entry in the store writes the whole object, with `config set --json-value 'auth.authenticators.<name>={"type":"social",…}'`; afterwards its fields are written one by one. A name is up to 32 lowercase letters, digits and hyphens, starts with a letter, and is not `credential`. A name such as `corp-token` does not make the entry a secret: only its secret fields are masked. A `clientSecret` is declared secret, so it is masked when read and is never sent to the browser; no part of `authenticators` may be listed in `public`.

| `type`                 | Several entries              | Fields                                                                                                                                                                                                                             |
| ---------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `username`             | no                           | `displayUsername` (`false`), in the deployment only, since it needs a column                                                                                                                                                       |
| `device-authorization` | no                           | `verificationUri` (`/device`, below the application's base path), `expiresIn` (`10m`), `interval` (`5s`), `clientIds` (`[nocobase-cli]`)                                                                                           |
| `bearer`               | no                           | none                                                                                                                                                                                                                               |
| `social`               | yes, one for each `provider` | `provider` (github, google, microsoft, apple, gitlab, discord, slack, wechat or line), `clientId`, `clientSecret`, `label` (the button's name; the provider's own when empty), `tenantId` (microsoft, shown only for it), `signUp` |
| `oidc`                 | yes                          | `discoveryUrl`, or `authorizationUrl` and `tokenUrl`, with an optional `userInfoUrl`; `clientId`, `clientSecret`, `label` (the button's name), `scopes` (`openid profile email`), `pkce` (`true`), `signUp`                        |
| `two-factor`           | no                           | `issuer` (`NocoBase`), the name authenticator apps show; `trustDeviceDays` (`30`), from 0 to 365, where 0 asks for a code at every sign-in                                                                                         |
| `api-key`              | no                           | none; provided by `@nocobase/app-plugin-api-keys`                                                                                                                                                                                  |

`signUp: create`, the default, creates a user for an unknown account; `signUp: existing` refuses it.

The name of an `oidc` entry is its Better Auth provider id. It is stored in the `account` table and is part of the callback URL, `<app.publicOrigin><base path>/api/auth/callback/<name>`, so renaming an entry detaches the accounts linked to it. A `social` entry uses its `provider` instead of its name.

## What wins

- **Code before configuration.** A Better Auth plugin in `plugins`, a provider in `socialProviders`, or a `genericOAuth()` provider in code replaces the managed one with the same id. The rest stay managed, and all OAuth providers share one `genericOAuth()` plugin.
- **`username` is on by default.** An application that says nothing about it still gets `username()`. An entry with `type: username` and `enabled: false` turns it off, unless code installs the plugin. Usernames already stored are kept.
- **One bad entry never stops the others.** An entry with a missing setting, an unknown type or a conflict is left out and logged by name, and the application starts. `pnpm nocobase config check` reports it as an error, except an unknown type, and saving a new invalid value is refused. Of two entries that conflict, the first stays active.
- **A silent identity provider does not hold up sign-in.** An `oidc` entry's discovery document is read on the first request that needs it, not at startup.

An authenticator changes no database. The table `two-factor` uses comes with the authentication plugin's own migration. `device-authorization` needs the application's `deviceCode` table ([Better Auth plugins](better-auth-plugins.md#device-login-for-a-cli)) and `api-key` the API keys plugin's migration.

## Two-factor authentication

The `two-factor` authenticator is Better Auth's `twoFactor()` with its table, pages and texts. It is off until `enabled: true`: an administrator turns on "Two-factor authentication" in System settings › Authentication, without a restart, or the deployment sets `auth.authenticators.two-factor.enabled`. The Default template lists the entry; an application without one adds `'two-factor': { type: 'two-factor', enabled: false }` to `server/config/auth.ts`, so that the page shows its switch, or adds it there with `+`.

- **Nobody has to use it.** Each person sets it up on Account and security with their password, an authenticator app and a first code, and saves the backup codes. People without a password cannot, and everybody else signs in as before.
- **It follows the password only.** Sign-in by email and by username answers `twoFactorRedirect: true` without a session, and the sign-in page asks for the six-digit code or a backup code. Social, OIDC and LDAP sign-in and sessions created by server code do not ask: the identity provider has its own second factor. It is no way to sign in by itself, so it does not count when the last one is turned off.
- **Trusted devices.** "Trust this device" leaves out the code for `trustDeviceDays`. With 0 the choice is gone and devices trusted before are asked again at once; another shorter period applies to devices trusted from then on.
- **Turning it off** for everybody keeps what people set up, and asks them again once it is back on. A person turns it off for themselves with their password.
- **A person who lost both the app and the backup codes** cannot sign in with the password. No page resets it: remove their `twoFactor` row and set `twoFactorEnabled` of their user to `false` in the database.
- `secret` and `backupCodes` are stored encrypted with the application's authentication secret and are never returned after setup, so changing that secret ends every enrollment. The QR code is drawn in the browser. Never log or send either.
- An application that has `twoFactor()` in `plugins` keeps it: code wins, the authenticator then has no effect, and the migration only adds the columns the application's own `twoFactor` table lacks (`verified`, `failedVerificationCount`, `lockedUntil`). Its rows stay, and rolling the migration back removes neither the table nor any of its columns. To move over, remove the plugin and its client plugin and the application's own sign-in step and account section, then turn the authenticator on; the people enrolled stay enrolled.

The sign-in step is drawn by `useAuthenticatorSignInMethods()` in place of every tab and button. A page that shows its own heading above takes it from `useTwoFactorChallenge()`, which returns `{ title }` while a code is asked for and `null` otherwise; see [the client reference](client-session-and-pages.md#the-second-step-of-a-sign-in).

## The browser side

Each registered type adds its own Better Auth client plugin, so `client/config/auth.ts` can be empty. It accepts `plugins`, which win over a type's plugin with the same id, and `authenticators`, the browser-side options of a type: `{ username: { type: 'username', enabled: false } }` leaves a type's client plugin out. An authenticator turned off on the server keeps its client plugin, so turning it on again needs no new browser build.

The sign-in page shows the authenticators in use through two hooks; see [offering more than one sign-in method](client-session-and-pages.md#offering-more-than-one-sign-in-method). A page without them draws no button for a provider that is turned on.

## Manage them over HTTP

System settings › Authentication edits the entries of the types that declare their fields; these routes manage every entry. They take a browser session, never an API key or an agent token; reading takes the `read` action of `authentication.settings` and the rest its `configure` action.

| Route                                                         | Purpose                                                                                             |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `GET /api/authentication/settings/authenticators`             | Every entry with its status, source, linked accounts and uses; the types and fields; the `revision` |
| `POST /api/authentication/settings/authenticators`            | Adds an entry                                                                                       |
| `PATCH /api/authentication/settings/authenticators/:name`     | Changes one, or restores the deployed definition with `restore: true`                               |
| `DELETE /api/authentication/settings/authenticators/:name`    | Deletes one that was added at runtime                                                               |
| `POST /api/authentication/settings/authenticators/:name/test` | Tries a draft's connection without saving it, a few times a minute for each person                  |

- A change is compiled with every other entry before it is saved, so one Better Auth refuses is not saved. It carries the `revision` it was read at; `409` `CONFIG_REVISION_CONFLICT` asks to read again.
- A secret is reported as set or not, never as its value. An empty one keeps the saved value; `null` removes any other field.
- **A kept secret stays with its server.** A change or a test draft that leads to another scheme, host or port needs its secret entered again. Otherwise `PATCH` answers `400` `AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED` and a test answers `ok: false` with `SECRET_REQUIRED`. When the deployment sets the secret, change the address there. The check reads every address in the entry, so a type of your own has to store its server as a URL, not as a bare host name.
- **An authenticator in use cannot be deleted.** While another setting declared as a reference to `auth.authenticators` names it, `usedBy` lists it and deleting answers `400` `AUTHENTICATION_AUTHENTICATOR_IN_USE`.
- **Changing who an account is asks first.** While accounts are linked, a change to one of the type's `identityFields` answers `400` `AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED` with the number of accounts, until it is sent with `confirmIdentityChange: true`.

**Linking.** A signed-in person can link an account of a managed authenticator to their own user whatever its email, including none. Signed out, an account whose email belongs to an existing user is not merged into that user: the sign-in is refused with `account_not_linked`, and the person links it in Account and security. A provider configured in code keeps the application's `account.accountLinking` policy.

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
    // The button on the sign-in page.
    publicSignIn: { label: 'Acme' },
  }),
});
```

- `build()` returns any of `plugins` (Better Auth plugins), `oauth` (one provider of the shared `genericOAuth()`; never create that plugin yourself) and `social` (`{ id, options }`). It is synchronous, runs again on every rebuild and must not open a connection. Throw a plain sentence to refuse the entry.
- `multiple` and `validateAll(entries)` limit how entries of one type combine. `pnpm nocobase config check` runs without the running application's types, so it only knows both when the variant is declared with `defineAuthenticatorVariant()` and the same values; a plain `configVariants` object checks fields alone, and the conflict then shows at startup.
- A Better Auth plugin that keeps state in memory should be created once and returned from every `build()`.
- `register()` returns a function that removes the type; call it in `shutdown()`.
- In the browser, resolve `clientAuthenticatorTypesToken` from `@nocobase/app-plugin-authentication/client` in `boot()` and register `{ type: 'acme', clientPlugin: () => acmeClient() }`, only when the type has a Better Auth client plugin. Register it before the application resolves its authentication client, which is created on first use.
- For System settings › Authentication, a type declares `label`, `fields` (each with a `path`, `label`, `secret`, `options` and the like, `advanced` to keep it under the collapsed "Advanced settings", `placeholder` for what the empty field shows, and `validate(value)` to say in the person's language why a typed value cannot be used), `identityFields`, `callbackHints()` for values to register with the provider, and `test()`. Without `fields` its entries are listed but not edited there.
- When an empty setting has a default the type derives, give `placeholder` a function `(app) => string | undefined` that returns the value in effect, and `undefined` when it cannot be known. Where that default follows another setting, the browser's type adds `settingPlaceholders(values)`, which returns the texts by path as the person types. A placeholder is never saved.
- For the sign-in page, `build()` also returns `publicSignIn` (`{ label, provider?, mode: 'button' | 'form', inApp? }`). Without it the type has no entry on the sign-in page. It is public: put no secret in it.
- In the browser, a type may add `icon`, drawn on its sign-in button and in the linked accounts of the Account and security page, `onSignInClick()` for its button (`signIn.social()` otherwise), and `inApp` (`match()` and `signIn()`) to sign in without a click inside the provider's own app. `signInForm`, `accountSecurityPanel` and `settingsForm` are loaders such as `() => import('./sign-in-form.js')`, so each component is fetched only when it is shown. Do not wrap them in `React.lazy()`.
- `description`, a text or a `{ key, ns, defaultValue }` of a client locale, says under the title of a type there is one of what it is for. `{{link}}` in it becomes a link to Account and security.
- `signInText`, a text of the same kind, is the whole text of the type's button, such as "Sign in with a passkey". Without it the sign-in page puts the `label` in a text of its own, "Continue with …".
- `onSignInClick()` and the panel throw `AuthenticatorError` from `@nocobase/app-plugin-authentication/client` for a failure only the type can explain, such as a prompt the person closed: `new AuthenticatorError({ key, ns, defaultValue }, code)`. Its text is shown to the person; the message of any other error never is.
- `settingsForm` replaces the generated fields on System settings › Authentication, while the page keeps the name, the callback URL, "Test connection" and the save bar. It gets `AuthenticatorSettingsFormProps`: `value` and `onChange` for the settings, `disabled`, and, for a form that needs more, `isCreate`, `readOnly`, `authenticator`, `typeMeta`, `fields`, `secrets` (which are saved, never their values), `problems` by field path, `callbackUrl` and `authBase`. While an authenticator is added (`isCreate`), `callbackUrl` follows the typed name and a form of your own type shows it when the provider needs one; while one is changed, the page already shows the type's `callbackHints` above the form, so do not show it again.

## Offer a type that is not running yet

An authenticator type of a plugin the application has but does not register can still be offered when an administrator adds an authenticator, with how to activate it. Nothing is registered by default. Do it in `boot()` of a client service provider:

```ts
import { authenticatorPlaceholdersToken } from '@nocobase/app-plugin-authentication/client';

container.resolve(authenticatorPlaceholdersToken).register({
  type: 'acme',
  title: 'Acme',
  activationPrompt:
    'Install @acme/app-plugin-sign-in and register it in client/plugins.ts and server/plugins.ts.',
});
```

`title` and `activationPrompt` are text or a `{ key, ns, defaultValue }` of a client locale, and `icon` is optional. Give `activation`, a loader of a component that gets `{ type }`, instead of `activationPrompt` to show something else than a line to copy. Once the server runs the type, its settings form takes the place of the placeholder. `register()` returns a function that removes it.

`passkeyPlaceholder`, from the same entry, is the placeholder of `@nocobase/app-plugin-auth-passkey`; the template registers it in `client/service-provider.ts`.

## Provide a type from the application

A provider that `social` and `oidc` cannot connect needs a type of its own. For a single application, a service provider in `server/providers/`, listed in `server/providers/index.ts`, registers it; no plugin is needed. Give the type a name no plugin uses, such as `acme-oauth`.

```ts
// server/providers/acme-sign-in.ts
import {
  authenticatorTypesToken,
  type AuthenticatorEntry,
} from '@nocobase/app-plugin-authentication/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

interface AcmeEntry extends AuthenticatorEntry {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly signUp: 'create' | 'existing';
}

export default class AcmeSignInProvider extends ServiceProvider<Application> {
  public readonly name = 'app/acme-sign-in';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(authenticatorTypesToken)
      .register<AcmeEntry>({
        type: 'acme-oauth',
        multiple: true,
        identityFields: ['clientId'],
        build: (entry, { name }) => {
          if (!entry.clientId || !entry.clientSecret)
            throw new Error('clientId and clientSecret must be set.');
          return {
            oauth: {
              providerId: name,
              name: 'Acme',
              clientId: entry.clientId,
              clientSecret: entry.clientSecret,
              disableSignUp: entry.signUp !== 'create',
              authorizationUrl: 'https://id.acme.example/authorize',
              tokenUrl: 'https://id.acme.example/token',
              getUserInfo: async ({ accessToken }) => {
                const response = await fetch('https://id.acme.example/me', {
                  headers: { Authorization: `Bearer ${accessToken ?? ''}` },
                  signal: AbortSignal.timeout(10_000),
                });
                const { data } = (await response.json()) as {
                  data?: { user_id?: string; name?: string; email?: string };
                };
                if (!data?.user_id) return null;
                return {
                  id: data.user_id,
                  name: data.name,
                  email: data.email || `${data.user_id}@${name}.invalid`,
                  emailVerified: false,
                };
              },
            },
            publicSignIn: { label: 'Acme' },
          };
        },
      });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Then add the entry, for example `acme: { type: 'acme-oauth', signUp: 'create' }`, and map its `clientId` and `clientSecret` with `env` as under [Configure](#configure). The callback URL, account matching, the sign-in button and linking under Account and security work as for `oidc`.

- `oauth` takes the options of a Better Auth `genericOAuth()` provider. `getToken({ code })` replaces a token exchange that is not standard, and `authorizationUrlParams` adds parameters to the authorization request. Set `pkce: false` when the platform does not support PKCE.
- `getUserInfo()` returns the platform's stable account id as `id`, or set `accountSubject`; `id` from `mapProfileToUser` is ignored.
- Better Auth refuses a sign-in without an email address. When the platform reports none, return an address ending in `.invalid`: nothing is ever sent to it.
- Better Auth stores the tokens `getToken()` returns as the person's own and lets them read them. Never return a token that belongs to the application or the organization; pass what `getUserInfo()` needs in `raw`.
- The type is configured in code, `config.yml` or the environment. To let the configuration store and the settings change its entries, provide it from a plugin, which declares the fields.

Feishu, DingTalk and WeCom need such a type. Write the provider as above, with these differences:

| Platform | What differs from `oidc`                                                                                                                                                                                | Account id |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Feishu   | The user info is wrapped in `data`; the email address needs the permission `contact:user.email:readonly`                                                                                                | `union_id` |
| DingTalk | The callback carries `authCode` instead of `code`; the token request is JSON with `clientId`, `clientSecret` and `grantType`; the user info takes the token in `x-acs-dingtalk-access-token`            | `unionId`  |
| WeCom    | The authorization request takes `appid` and `agentid`; the code is resolved with the corporation's own access token, which must not be returned; members have no email address the application can read | `userid`   |
