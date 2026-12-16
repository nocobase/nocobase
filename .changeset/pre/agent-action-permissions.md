---
'@nocobase/app-plugin-agents': minor
'@nocobase/app-plugin-authorization': minor
---

Enforce Agent action permissions and human-only exclusions on `OnlineAgent` (Chat Agent) credentials, add `actionScope` (`caller_business` | `custom`) with a database migration and API support, add actions-only mode (`showScopes`), inline human-only person icon tooltips, and shared helper loaders to `@nocobase/app-plugin-authorization`, and upgrade Agent editing to a full two-tab child page (`Basic settings` and `Action permissions`) with a sticky save bar reusing the shared permission editor UI.
