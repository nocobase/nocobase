---
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-users': patch
'@nocobase/app-template-default': patch
---

Signing out now leaves the signed-in pages as soon as the server confirms it, even when the next session read fails, and a password change that signs out other devices keeps this device marked current until its new session can be read. `useAuthentication()` adds `signedOut()`, `adoptSession(token)` and `pendingSessionToken`.
