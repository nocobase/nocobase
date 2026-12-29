# Sign-in methods as configuration (`auth.authenticators`)

TARGET's `server/config/auth.ts` lists the ways to sign in under `authenticators` as plain data instead of building Better Auth plugins in code, and its `client/config/auth.ts` lists none. An administrator or the CLI can then turn one off, or add a social or OIDC provider, without a restart.

**This migration is optional.** Both former files keep working unchanged after the dependency update, with the same endpoints, sessions and accounts. No migration runs and no data changes. Keep the former form when the project prefers its sign-in methods in code, or migrate one method at a time: `plugins` and `socialProviders` work beside `authenticators` and win over an authenticator with the same id.

`@nocobase/app-server`, `@nocobase/app-plugin-authentication` and `@nocobase/app-plugin-api-keys` must be updated together. With an older API keys plugin the `api-key` type does not exist, so keep `apiKey()` and `apiKeyClient()` in code.

## The server file

Before:

```ts
const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  defaults: {
    plugins: [
      username({ displayUsername: false }),
      apiKey(),
      deviceAuthorization({
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        validateClient: (clientId) => CLI_CLIENT_IDS.has(clientId),
      }),
      bearer(),
    ],
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
  },
});
```

After:

```ts
const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: CLI_CLIENT_IDS, // an array now, no longer a Set
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
  },
});
```

Keep every other setting of the project's file, such as `fields`, `env`, `account` and `passwordReset`.

## The client file

Before:

```ts
const auth: AppConfigFactory<AuthConfig> = defineAppConfig((_runtime) => ({
  plugins: [
    usernameClient({ displayUsername: false }),
    apiKeyClient(),
    deviceAuthorizationClient(),
  ],
}));
```

After:

```ts
const auth: AppConfigFactory<AuthConfig> = defineAppConfig((_runtime) => ({}));
```

The registered plugins add these three. Keep any other client plugin or option the project added.

## Steps

1. Update the dependencies and start the application with both files unchanged. Sign in, and compare `GET /api/auth/api-key/list` and the `/device` page with BASE.
2. For each entry of `plugins` and `socialProviders`, decide whether it moves:
   - `username()`, `apiKey()`, `deviceAuthorization()` and `bearer()` move when they use only the options shown above. Keep in code an entry with another option, a callback or a schema, such as a `validateClient` that is not a plain list, or an `apiKey([...])` with several configurations.
   - A provider in `socialProviders` with only a client id and secret becomes `type: social`, with `provider` set to its former key.
   - A `genericOAuth()` provider without callbacks (`getUserInfo`, `mapProfileToUser`) becomes `type: oidc`. **Name the entry exactly as the former `providerId`**: the name is stored in the `account` table and is part of the callback URL, so another name detaches every linked account. A name holds up to 32 lowercase letters, digits and hyphens and starts with a letter; keep a provider whose `providerId` does not fit in code.
   - `ldap(runtime)`, `organization()` and every other plugin stay in `plugins`.
   - `passkey()` stays, or moves as [Passkeys](#passkeys) describes.
   - `twoFactor()` stays, or moves as [Two-factor authentication](#two-factor-authentication) describes.
     Moving `apiKey()` also applies the key rules to Better Auth's own `POST /api/auth/api-key/create`, which skipped them for a plugin built in `server/config/auth.ts`: with `apiKeys.allowSameAsMe` off, the default, it answers `403` `SAME_AS_ME_DISABLED`. A project whose code calls that endpoint creates a key with permissions through `POST /api/apiKeys` instead, or turns the rule on. Keys that exist keep working.
3. Remove each moved entry from `plugins` or `socialProviders`. An entry left in both places stays controlled by code, and turning the authenticator off then has no effect.
4. Move secrets from `process.env` reads in the file to `env` of `defineAuthConfig`, for example `AUTH_GITHUB_CLIENT_SECRET: envString('authenticators.github.clientSecret')`. Never write a secret in the file.
5. Remove the moved client plugins from `client/config/auth.ts`, and imports and dependencies nothing else uses.
6. Run `pnpm nocobase config check`, then `lint`, `typecheck`, `test` and `build`.

## The sign-in page

`client/pages/auth/login.tsx` belongs to the application, so updating the dependencies does not change it. **Until it uses the two hooks below, an OIDC, social or instant messaging authenticator added in System settings › Authentication does not appear on the sign-in page.** The page works as before otherwise, and TARGET's settings page then wrongly counts such an authenticator as shown once the lists below are removed: change both files together, or neither.

```diff
+import {
+  useAuthenticatorSignInButtons,
+  useAuthenticatorSignInMethods,
+} from '@nocobase/app-plugin-authentication/client';

+const methods = useAuthenticatorSignInMethods([passwordMethod]);
+const providers = useAuthenticatorSignInButtons();

-<AuthMethods labels={labels} methods={[passwordMethod]} />
+<AuthMethods labels={labels} methods={methods} providers={providers} />
```

`passwordMethod` is the object the page passed in `methods` before. Keep the project's own page design; only these two values change.

- **A tab or button the project added itself** goes in the argument of the matching hook. When it is for an authenticator the project moved to `authenticators`, remove it instead: the hook draws it, and otherwise the page shows it twice. One that keeps its own design stays, with the authenticator's name as its `id`, which leaves the hook's entry out.
- **A button that signs in with an authenticator** keeps working without the hooks. It stays after the authenticator is turned off, though, and then fails.
- **`client/extensions/nocobase-auth-methods/auth-methods.tsx`**: take TARGET's, or merge its one change. From three providers on it showed icons only; it now does so only when every provider has an icon, which an OIDC authenticator has not.

Then clean up `client/plugins.ts`. The former template registered `authentication({ signInButtons: [], signInMethods: [] })`. An empty list still means that the page renders none, so System settings › Authentication would report every authenticator as not shown:

```diff
-authentication({ signInButtons: [], signInMethods: [] }),
+authentication(),
```

- A list that names what the hooks now show goes too. Remove both options once every entry comes from the hooks.
- Keep a list only while the page renders fixed entries, such as `signInMethods: ['ldap']` for the project's own LDAP tab. A declared list is complete, so add the names of the authenticators the hooks show to it.
- A provider configured in code (`socialProviders`, `genericOAuth()`) with a button of the project's own must stay in `signInButtons`, or the settings page reports it as having no button.

## The account and security page

An application that uses the plugin's page has nothing to do. One that replaced it (`accountSecurityComponentLoader`) or ejected it adds the sections authenticator types bring, such as setting up a second factor, below the linked accounts:

```tsx
import { AuthenticatorSecurityPanels } from '@nocobase/app-plugin-authentication/client';

<AuthenticatorSecurityPanels
  client={client}
  user={session?.user}
  accounts={accounts}
/>;
```

`accounts` is `{ items }` with what `client.listAccounts()` answers, and may be left out. An ejected System settings › Authentication page has to be ejected again: `client/page-parts/authentication-settings-page` now exports `AuthenticatorsTab`, which holds every authenticator with the password, registration and recovery settings, in place of `MethodsTab`, `RegistrationTab` and `PasswordTab`. Eject the page anew and move the project's own changes over.

A login page the project keeps hides its password form while an administrator has password sign-in off:

```tsx
import { usePasswordSignInAvailable } from '@nocobase/app-plugin-authentication/client';

const passwordAvailable = usePasswordSignInAvailable();
// Pass [] instead of the password method, and leave out the text and links that belong to it, while it is `false`.
const methods = useAuthenticatorSignInMethods(
  passwordAvailable ? [passwordMethod] : [],
);
```

## Two-factor authentication

TARGET's authentication plugin brings two-factor authentication, with a migration that adds `user.twoFactorEnabled` and the `twoFactor` table. It is off, and nothing changes for anybody until it is turned on.

1. Add the entry to `authenticators` in `server/config/auth.ts`, so that System settings › Authentication lists it with its switch. Without it an administrator adds it there with `+`.

   ```ts
   'two-factor': {
     type: 'two-factor',
     enabled: false,
     issuer: 'NocoBase', // the name authenticator apps show
     trustDeviceDays: 30,
   },
   ```

2. **Make sure the sign-in page uses `useAuthenticatorSignInMethods()`** ([above](#the-sign-in-page)). A page without it shows no second step, and the people who set two-factor authentication up cannot get past their password. Take the heading of the step from `useTwoFactorChallenge()`, as TARGET's `client/pages/auth/login.tsx` does.
3. An account and security page of the project's own needs `<AuthenticatorSecurityPanels />` ([above](#the-account-and-security-page)), or nobody can set it up.

A project that built two-factor authentication itself, from the former guide at `/settings/authentication/two-factor`, keeps working: `twoFactor()` in `plugins` wins over the authenticator, and the migration keeps an existing `twoFactor` table and its rows, in a rollback too, and only adds the columns it lacks: `verified`, `failedVerificationCount` and `lockedUntil`. Never delete the project's own migration. To move over, remove `twoFactor()`, `twoFactorClient()` and the project's own sign-in step and account section, and turn the authenticator on; the people enrolled stay enrolled. That guide, its `authenticationTwoFactorGuide` ejectable unit and its texts are gone: a project that ejected the page removes it with its registration.

## Passkeys

TARGET preinstalls `@nocobase/app-plugin-auth-passkey` in `devDependencies` without registering it, and its `client/service-provider.ts` registers `passkeyPlaceholder`, so that `+` in System settings › Authentication shows the command that registers the plugin. TARGET's `client/extensions/nocobase-auth-methods/auth-methods.tsx` shows a provider's optional `text` in place of "Continue with …"; without that change the button reads "Continue with Passkey". Merge all three; do not register the plugin unless the project asks for passkeys. When it does, `pnpm nocobase plugin register auth-passkey` is enough, and the plugin's `nocobase-app-plugin-auth-passkey` Skill covers the settings.

A project that built passkeys itself, from the former guide at `/settings/authentication/passkey`, keeps working without the plugin. To move over, register the plugin, remove `passkey()`, `passkeyClient()`, the project's own sign-in button and account section, and add the authenticator. When the project passed an `rpID` other than the domain of `app.publicOrigin`, set the same one in the deployment's `auth.authenticators.passkey.rpID`; another domain makes every registered passkey unusable. The plugin's migration keeps the project's `passkey` table and its rows, in a rollback too. The plugin reads the former guide's columns, with `credentialID` stored as `credentialId`; a table of another shape needs a new migration first. Never delete the project's own migration.

## The former guide pages

The single sign-on, two-factor and passkey guides under `/settings/authentication/` are gone, with `AUTHENTICATION_SSO_GUIDE_ROUTE_ID`, `AUTHENTICATION_TWO_FACTOR_GUIDE_ROUTE_ID`, `AUTHENTICATION_PASSKEY_GUIDE_ROUTE_ID`, the `authenticationSsoGuide` and `authenticationPasskeyGuide` ejectable units, and the `client/page-parts/sso-guide-page` and `client/page-parts/method-guide-page` entries. Search the project for these names and for `/settings/authentication/sso`, `/two-factor` and `/passkey`:

- A project that ejected a guide removes the page with its route registration, or keeps it with its own copy of the content it imported.
- A `routeComponentOverrides` entry for one of the route ids goes away.
- A replaced or ejected Authentication page no longer needs `<Outlet />`.
- `GET /api/authentication/settings` no longer returns `guide` or `configNote` with a method. Remove what reads them.

## Linked accounts

Accounts of an authenticator are matched by the provider's own id. Signed out, a person whose provider account has the email of an existing user is no longer merged into that user: the sign-in is refused and says to link the account in Account and security first, where linking works whatever the email. Accounts linked before the upgrade keep signing in. A provider configured in code keeps the project's `account.accountLinking`, so a project that relies on merging by verified email keeps that provider in code.

An OIDC authenticator reads the account id from `sub`. Changing its issuer, client or endpoints while accounts are linked asks for a confirmation in the settings, because the provider may then name the same people differently.

## Verify

- [ ] Signing in with a username and with an email address works, and an existing session survives the upgrade.
- [ ] An existing API key still authenticates, and Personal settings › Personal API keys lists it.
- [ ] A CLI signs in through `/device`, with every client id the project accepted before; an unknown client id is refused.
- [ ] Every single sign-on or social account linked before the upgrade signs in to the same user.
- [ ] System settings › Authentication shows the same methods as before.
- [ ] `pnpm nocobase config set auth.authenticators.device.enabled=false --target store` turns the device sign-in off without a restart, and `config unset` restores it.
- [ ] With the hooks, an OIDC or social authenticator added in System settings › Authentication appears on the sign-in page after a reload, signs in, and goes away once it is turned off. The settings page lists it under "Sign-in page contents".
- [ ] With two-factor authentication turned on, a person sets it up on Account and security, and their next sign-in with the password asks for the code. A person without it signs in as before.
- [ ] `+` in System settings › Authentication offers Passkey and shows the registration command, or the settings form once the plugin is registered.
- [ ] The password form still shows while `GET /api/authentication/signIn` fails.
- [ ] The log names no authenticator that could not be used.

To go back, unset every stored `auth.authenticators.*` value, which the former package versions do not know, and restore the two files.
