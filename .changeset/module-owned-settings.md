---
'@nocobase/app-plugin-config': minor
'@nocobase/app-client': minor
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification': patch
---

**Breaking change** — Remove the centralized `/settings/config` page, its client options and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings.
