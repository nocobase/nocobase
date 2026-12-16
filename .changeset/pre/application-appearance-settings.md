---
'@nocobase/app-plugin-config': minor
'@nocobase/app-client': minor
'@nocobase/app-server': minor
'@nocobase/i18n': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

System settings start with a new Application & appearance category. Its page, Interface and appearance, lets administrators change the application's name, logos, color scheme, theme, layout and default language through `/api/config/appearance`, with a permission a role can be granted (`config.appearance`).

The default language applies without a restart in applications that declare `apply: 'live'` for `i18n`, as the Default template now does. People who chose a language themselves keep it. `I18nRuntime` gains `setDefaultLocale()`, and `SYSTEM_SETTINGS_CATEGORIES` gains `application`, ordered before `account`.
