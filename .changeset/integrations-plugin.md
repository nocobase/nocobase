---
'@nocobase/app-plugin-integrations': minor
'@nocobase/app-plugin-mail': minor
'@nocobase/app-template-default': patch
'@nocobase/app-cli': patch
'@nocobase/app-skills': patch
---

Add the Integrations plugin: System settings › System › Integrations shows one card per external service, what it is used for as its tags, filters and tabs, saves its settings into the application configuration without a restart, and tells how to enable a plugin that is installed but not registered. Several plugins can share one service's card. Mail's Gmail, Microsoft 365 and IMAP/SMTP services can be set up there, on the Google, Microsoft and IMAP / SMTP cards. The Default template registers it and applies what it saves in `server/config.ts`, and `pnpm build` keeps the integration cards of development plugins.
