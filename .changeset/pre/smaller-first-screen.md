---
"@nocobase/i18n": patch
"@nocobase/app-client": patch
"@nocobase/app-skills": patch
"@nocobase/app-plugin-agents": patch
"@nocobase/app-plugin-approvals": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-department": patch
"@nocobase/app-plugin-mail": patch
"@nocobase/app-plugin-notification-web-push": patch
"@nocobase/app-plugin-users": patch
---

Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
