---
'@nocobase/app-plugin-config': minor
'@nocobase/app-client': minor
'@nocobase/app-cli': patch
'@nocobase/app-server': patch
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-notification-providers': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification': patch
---

**Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
