---
'@nocobase/app-plugin-mail': minor
'@nocobase/app-plugin-mail-example': patch
'@nocobase/app-template-default': patch
---

Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size, log retention, push and the page shown after connecting there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters. Each has a name that can be changed at any time, while accounts keep referring to a generated id. Changes to one written in `config.yml` are saved over it without editing the file, and clearing a field returns to the file's value. What `config.locked` or an environment variable covers stays locked.

These changes need the new `mail.settings/manage` permission, which the root role holds; grant it to any other role that should configure Mailboxes. `mail.admin/manage` still only retries and cancels members' jobs. `GET /api/mail/settings/overview` no longer accepts an Agent's run token, because it describes the deployment. An application that ejected the `mailGetSettingsOverview` route ejects it again: `buildMailSettingsOverview()` takes the configuration's `items` instead of `env` and `layers`, and `configLayers()` is gone.

The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes and configuration paths are unchanged.

`mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize`, `mail.logRetentionDays`, `mail.oauthReturnUrl`, `mail.pushWebhookUrl` and `mail.pushWebhookSecret` now apply live. The new `mail.pushEnabled` (`MAIL_PUSH_ENABLED`, default `true`) turns push off while its address and secret stay configured, and the webhook refuses notifications whenever push is off or has no address. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.
