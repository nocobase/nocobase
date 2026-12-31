---
'@nocobase/app-plugin-authentication': minor
'@nocobase/app-plugin-api-keys': minor
---

Configure the ways to sign in as plain data under `auth.authenticators`: usernames, device authorization, bearer tokens, social and OIDC providers, and API keys. A change in `config.yml` or the configuration store applies on every instance without a restart, and one broken entry no longer affects the others. Plugins add their own types with `authenticatorTypesToken`, `defineAuthenticatorVariant()` and `clientAuthenticatorTypesToken`. Existing `plugins` and `socialProviders` keep working and win over an authenticator with the same id.
