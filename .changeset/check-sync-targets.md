---
'@nocobase/app-plugin-user-sync': patch
'@nocobase/app-plugin-auth-ldap': patch
---

Require fresh credentials when a sync source changes servers or edits an ambiguous address. Reject commas and semicolons in LDAP hostnames.
