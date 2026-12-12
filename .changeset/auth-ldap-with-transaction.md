---
'@nocobase/app-plugin-auth-ldap': patch
---

Write LDAP sign-ins through the authentication plugin's `Auth.withTransaction()`, and refuse a sign-in whose profile update a user hook declines instead of failing after the commit.
