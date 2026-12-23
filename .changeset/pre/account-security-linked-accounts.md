---
'@nocobase/app-plugin-authentication': patch
---

The Account and security page shows linked accounts, two-factor authentication and passkeys above the signed-in devices. A provider an authenticator configures is listed there under its sign-in page name, in the person's language, with the icon its type registers. `GET /api/authentication/providers` returns them as the optional `label` and `authenticatorType`; `name` is unchanged.
