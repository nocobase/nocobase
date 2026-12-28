---
'@nocobase/app-plugin-auth-passkey': minor
---

Sign in with a passkey: a fingerprint, face, screen lock or security key. `pnpm nocobase plugin register auth-passkey` registers the plugin; an administrator then adds Passkey on System settings › Authentication.

- The single `passkey` authenticator has the settings `rpName`, `rpID` and `origin`, which apply without a restart. `rpID` and `origin` are under Advanced settings, where an empty field shows the domain or address of the application in effect.
- The sign-in page shows "Sign in with a passkey". People add, name, rename and delete their passkeys on Account and security.
- A migration creates the `passkey` table. An application that enabled Better Auth's `passkey()` in its own code before keeps its table, in a rollback too.
- A passkey never counts as the last way to sign in.
