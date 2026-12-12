---
'@nocobase/app-plugin-mail': patch
---

The Mail settings overview lists a service switched off with `enabled: false` under `mail.providers` as Disabled, with its accounts, instead of leaving it out, and `listProviders({ includeDisabled: true })` lists such services.
