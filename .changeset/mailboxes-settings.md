---
'@nocobase/app-plugin-mail': minor
'@nocobase/app-template-default': patch
---

Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size and log retention there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters; one written in `config.yml` stays read only. The `mail.admin/manage` permission, which until now only retried and cancelled members' jobs, also covers these changes: review the roles that hold it.

The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes, permissions and configuration paths are unchanged.

`mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize` and `mail.logRetentionDays` now apply live. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.
