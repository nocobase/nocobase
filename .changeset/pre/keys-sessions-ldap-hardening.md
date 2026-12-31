---
'@nocobase/session': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-auth-ldap': patch
---

Refuse API keys sent in a custom `apiKeyHeaders` header on routes that require a sign-in, keep a key's idle rule and reminders when the key is edited, refuse every API key on `GET /api/authorization/permissionSets/grantableOptions`, leave a session that was only read unchanged, keep a session started over a stale cookie or after a sign-out in the same request, and refuse an LDAP DN whose BER value is not followed by a separator.
