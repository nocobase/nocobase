---
'@nocobase/app-plugin-config': minor
'@nocobase/app-skills': patch
---

The Application configuration page at `/settings/config` no longer has a permission of its own, so roles and API keys no longer list Application configuration among the permissions to grant. Every signed-in person who knows the address can open the page and read `GET /api/config` and `GET /api/config/status`, with secrets redacted.

BREAKING: the `config.application` permission and the `settings.config` page permission are removed, and a migration removes both from stored roles. Scoped API keys and service-account keys can no longer read the two routes. `readonlyReason` in their answers is never `noPermission` any more.
