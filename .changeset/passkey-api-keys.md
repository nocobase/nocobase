---
'@nocobase/app-plugin-api-keys': patch
---

An API key cannot reach the passkey endpoints under `/api/auth/passkey/`: the server answers `403` `API_KEY_SESSION_FORBIDDEN`.
