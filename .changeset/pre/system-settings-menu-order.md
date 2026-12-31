---
'@nocobase/app-client': patch
'@nocobase/app-skills': patch
'@nocobase/app-plugin-users': patch
'@nocobase/app-plugin-authorization': patch
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-notification': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-scheduler': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-config': patch
'@nocobase/app-plugin-foundation': patch
'@nocobase/app-template-default': patch
---

Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
