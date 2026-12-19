---
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-api-keys': patch
'@nocobase/app-template-default': patch
---

Separate chat, personal and administrative Agent access and configure each agent's business, portal and system actions. Enforce key scopes and sign-in requirements for Agent writes with custom API key headers. Preserve authorization checks for previously ejected variable, skill, usage and runner routes. Stop application replicas before migrating existing grants and review custom API clients and ejected routes for the new paths.
