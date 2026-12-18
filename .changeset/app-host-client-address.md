---
'@nocobase/app-host': patch
'@nocobase/app-server': patch
---

Apps served in-process by the App host now see the address of the connection the host accepted. `getClientAddress()` reads it, so per-client rate limits and the authentication rate limits count each client separately instead of putting every request in one shared bucket.
