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
   - `ldap(runtime)`, `twoFactor()`, `passkey()`, `organization()` and every other plugin stay in `plugins`.
     Moving `apiKey()` also applies the key rules to Better Auth's own `POST /api/auth/api-key/create`, which skipped them for a plugin built in `server/config/auth.ts`: with `apiKeys.allowSameAsMe` off, the default, it answers `403` `SAME_AS_ME_DISABLED`. A project whose code calls that endpoint creates a key with permissions through `POST /api/apiKeys` instead, or turns the rule on. Keys that exist keep working.
3. Remove each moved entry from `plugins` or `socialProviders`. An entry left in both places stays controlled by code, and turning the authenticator off then has no effect.
4. Move secrets from `process.env` reads in the file to `env` of `defineAuthConfig`, for example `AUTH_GITHUB_CLIENT_SECRET: envString('authenticators.github.clientSecret')`. Never write a secret in the file.
5. Remove the moved client plugins from `client/config/auth.ts`, and imports and dependencies nothing else uses.
6. Run `pnpm nocobase config check`, then `lint`, `typecheck`, `test` and `build`.

## Verify

- [ ] Signing in with a username and with an email address works, and an existing session survives the upgrade.
- [ ] An existing API key still authenticates, and Personal settings › Personal API keys lists it.
- [ ] A CLI signs in through `/device`, with every client id the project accepted before; an unknown client id is refused.
- [ ] Every single sign-on or social account linked before the upgrade signs in to the same user.
- [ ] System settings › Authentication shows the same methods as before.
- [ ] `pnpm nocobase config set auth.authenticators.device.enabled=false --target store` turns the device sign-in off without a restart, and `config unset` restores it.
- [ ] The log names no authenticator that could not be used.

To go back, unset every stored `auth.authenticators.*` value, which the former package versions do not know, and restore the two files.
