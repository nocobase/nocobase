---
'@nocobase/app-template-default': minor
---

List the ways to sign in as `authenticators` in `server/config/auth.ts`, and leave `client/config/auth.ts` empty, because the registered plugins add their own client plugins. The API key rules now also apply to Better Auth's own key creation endpoint.
