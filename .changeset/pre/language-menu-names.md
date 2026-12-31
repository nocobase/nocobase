---
'@nocobase/i18n': patch
'@nocobase/app-plugin-i18n': patch
'@nocobase/app-plugin-demo-mode': patch
'@nocobase/app-plugin-notification': patch
---

Show fixed names for the twelve supported languages in language menus, so Simplified and Traditional Chinese read 简体中文 and 繁體中文 instead of naming a region, and name them by script in notification template previews. Add `getLocaleDisplayName` to `@nocobase/i18n` for naming a language in the interface language.
