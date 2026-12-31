---
'@nocobase/app-plugin-user-sync': patch
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-auth-ldap': patch
---

Store sync sources separately so LDAP search settings remain visible and a sync source no longer prevents deleting its authenticator.
