---
'@nocobase/app-plugin-authentication': patch
---

Keep people signed in when a session read fails with a server error, a rate limit or a lost connection, and keep a signed-in page mounted while the session is read again. Changing the password with "Sign out of other devices" now takes the new session in place, so this device stays marked current and realtime follows it. The device list says to sign in again instead of offering a retry that keeps failing, the password actions ignore a second submit, and a `redirect` with control characters no longer breaks sign-in. The unused `redirectTo` option of the password sign-in and registration actions is removed, error messages no longer load every English page message, and the skill and README now match Better Auth 1.7 and the current permission model.
