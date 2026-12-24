---
'@nocobase/app-plugin-authentication': patch
---

Export `useSessionIdentity()` from the client entry: who is signed in as `user id:session id`, or `null` while nobody is or outside `AuthenticationProvider`, so a plugin can follow sign-in and sign-out without requiring the provider.
