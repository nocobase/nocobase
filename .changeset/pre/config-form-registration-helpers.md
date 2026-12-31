---
'@nocobase/app-client': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-plugin-notification': patch
'@nocobase/app-skills': patch
---

Plugins can register application configuration forms with `defineConfigFormsProvider` or `registerConfigForms` from `@nocobase/app-client/config`. Agents, Knowledge, File, Mail and Notification now remove their forms when the client shuts down.
