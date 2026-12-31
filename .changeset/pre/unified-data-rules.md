---
"@nocobase/app-skills": patch
"@nocobase/authorization": patch
"@nocobase/app-plugin-authorization": patch
"@nocobase/app-plugin-authz-default-access": patch
"@nocobase/app-plugin-authz-sharing-rules": patch
"@nocobase/app-plugin-authz-restriction-rules": patch
"@nocobase/app-plugin-users": patch
---

Add user record scopes for self, department and non-protected accounts. Offer directory-dependent scopes only when relevant account attributes are populated. Document the page and action permissions of each rule plugin. Require a signed-in person for rule management, including previously ejected API routes. Support unified resource references in data rules and migrate rule administration permissions and user record scopes with rollback support.

If you ejected any of the five Data rules pages from `@nocobase/app-plugin-authorization`, migrate the overrides in `client/overrides/` to the corresponding rule plugin (`@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules` or `@nocobase/app-plugin-authz-restriction-rules`).
