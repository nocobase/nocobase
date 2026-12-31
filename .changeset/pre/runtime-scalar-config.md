---
'@nocobase/app-server': patch
'@nocobase/app-cli': patch
'@nocobase/app-skills': patch
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-mail': patch
'@nocobase/app-template-default': patch
---

Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
