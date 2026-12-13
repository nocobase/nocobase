---
"@nocobase/authorization": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-authz-default-access": patch
"@nocobase/app-plugin-authz-sharing-rules": patch
"@nocobase/app-plugin-authz-restriction-rules": patch
"@nocobase/app-plugin-users": patch
---

Add user record scopes for self, department and non-protected accounts. Move rule administration pages into their plugins and require a signed-in person for rule management. Support unified resource references in data rules and migrate rule administration permissions and user record scopes with rollback support.
