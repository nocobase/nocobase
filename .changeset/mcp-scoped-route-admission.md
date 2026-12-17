---
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-authentication': minor
---

MCP access no longer lists actions a scoped API key or a service account's key cannot call because their route does not accept scoped keys, and leaves out modules with no action left. Authentication adds `auth.admits()`, which asks a route's `auth.required()` whether it would admit a credential without running the route, and lets `scopedKeys` be a function that decides per session.
