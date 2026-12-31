# @nocobase/app-plugin-auth-passkey

## 3.0.0-beta.1

### Minor Changes

- 0e2d7ef: Sign in with a passkey: a fingerprint, face, screen lock or security key. `pnpm nocobase plugin register auth-passkey` registers the plugin; an administrator then adds Passkey on System settings › Authentication.

  - The single `passkey` authenticator has one setting on the page, the name the browser shows (`rpName`), which applies without a restart. The domain and the sign-in address follow from `app.publicOrigin`, or from the address of the request without it; a deployment can set `rpID` and `origin` in its configuration.
  - The sign-in page shows "Sign in with a passkey". People add, name, rename and delete their passkeys on Account and security.
  - A migration creates the `passkey` table. An application that enabled Better Auth's `passkey()` in its own code before keeps its table, in a rollback too.
  - A passkey never counts as the last way to sign in.

### Patch Changes

- Updated dependencies [0e2d7ef]
  - @nocobase/app-plugin-authentication@3.0.0-beta.8

## 3.0.0-beta.0

### Minor Changes

- Initial package version.
