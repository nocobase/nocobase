---
'@nocobase/app-plugin-mail': patch
---

Start the application when Mailboxes is registered without its `mail` configuration section. The OAuth callback and starting an authorization now use the built-in defaults instead of failing. `@nocobase/app-plugin-mail/server/route-kit` exports `resolveMailConfig`. The unused `factory` and `environmentVariables` members of `nocobase.appConfig` in the package manifest are removed; `pnpm nocobase config env` lists the variables.
