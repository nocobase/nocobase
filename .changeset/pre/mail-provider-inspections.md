---
'@nocobase/app-plugin-mail': patch
'@nocobase/app-server': patch
---

Use shared named entry operations for Mailbox settings and prevent deletion of saved Providers when a deployment lock takes effect. Custom routes calling `buildMailSettingsOverview()` now pass `providerInspections` from `namedEntryConfig(config, 'mail.providers').inspect()` in place of `providerGroup` and `locked`.
