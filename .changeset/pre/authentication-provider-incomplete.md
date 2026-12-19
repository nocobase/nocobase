---
'@nocobase/app-plugin-authentication': patch
---

System settings › Authentication no longer reports single sign-on or social sign-in as on when its providers lack required settings. A provider configured without its client id or client secret, or a `genericOAuth()` provider without a discovery or authorization URL, is now named on its row with what it lacks, and the row shows "Incomplete" while no provider is complete. `GET /api/authentication/settings` reports this as the `incomplete` status and the new `incompleteProviders` field.
