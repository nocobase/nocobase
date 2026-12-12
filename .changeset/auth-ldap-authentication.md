---
'@nocobase/app-plugin-authentication': patch
---

Record `POST /api/auth/sign-in/ldap` from `@nocobase/app-plugin-auth-ldap` in the audit log as a sign-in attempt and document it as a public operation in the API document, and point the authentication Skill's table of sign-in mechanisms to the `nocobase-app-plugin-auth-ldap` Skill for LDAP and Microsoft Active Directory.
