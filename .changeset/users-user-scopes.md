---
'@nocobase/app-plugin-users': minor
---

Add user scopes for choosing people: `userScopeServiceToken` resolves an ordered list of conditions (specific users, users with a role, or a type another plugin registers, such as a department) into the enabled people it names, without duplicates and in configuration order, with clear errors for an unregistered type or a deleted role. `POST /api/users/scopes/resolve`, `GET /api/users/scopes/candidates` and `GET /api/users/scopes/types` serve it over HTTP, and the exported `UserScopePicker` edits a scope, with paged user search, reordering, a preview and phone layout; other plugins add their own condition types through `userScopeTypesToken`.
