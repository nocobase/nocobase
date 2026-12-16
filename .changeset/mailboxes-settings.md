---
'@nocobase/app-plugin-mail': minor
'@nocobase/app-plugin-mail-example': patch
'@nocobase/app-server': patch
'@nocobase/app-template-default': patch
---

Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size, log retention, push and the page shown after connecting there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters. Each has a name that can be changed at any time, while accounts keep referring to a generated id. Changes to one written in `config.yml` are saved over it without editing the file. The `mail.admin/manage` permission, which until now only retried and cancelled members' jobs, also covers these changes: review the roles that hold it.

The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes, permissions and configuration paths are unchanged.

`mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize`, `mail.logRetentionDays`, `mail.oauthReturnUrl`, `mail.pushWebhookUrl` and `mail.pushWebhookSecret` now apply live. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.

Plugins can add Provider types to the page: a definition registered through `mailProviderRegistryToken` declares its `settings`, and Mail builds the form, validates the values, seals the secrets and stores them. `app.config.defineSections()`, which this uses, is now part of the configuration accessor's type.
