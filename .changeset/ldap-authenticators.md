---
'@nocobase/app-plugin-auth-ldap': minor
'@nocobase/app-plugin-authentication': minor
---

Sign in with several LDAP directories. With the LDAP plugin registered, an administrator adds LDAP / Active Directory authenticators on System settings › Authentication, each with its own servers, sign-in address and linked accounts, and tests the connection before saving. The sign-in page offers them without a restart and without code.

- An application that uses the `ldap` configuration section and `ldap(runtime)` keeps working without a change. An authenticator named after that section's `providerId` (`ldap` by default) signs the same people in to the same users.
- Without `ldap(runtime)` and without a server in the `ldap` section, System settings › Authentication no longer lists the unused LDAP method.
- Changing the setting an authenticator recognizes people by, such as its external ID attribute, now also asks for confirmation when a user synchronization source uses the authenticator. The confirmation names the sources and the number of linked accounts.
