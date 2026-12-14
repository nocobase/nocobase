---
'@nocobase/app-plugin-users': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-authorization': patch
---

Allow personal and system API keys to read the user directory with an explicit sensitive permission. Keep account changes restricted to signed-in people and exclude directory access from quick selections and the read-only template.
