---
'@nocobase/app-plugin-auth-ldap': patch
---

Write LDAP sign-ins through the authentication plugin's `Auth.withTransaction()`, and refuse a sign-in whose profile update a user hook declines instead of failing after the commit. The service's construction options (`AuthLdapServiceOptions`, including `writes`) are no longer exported: the provider builds the service, and other code resolves it with `authLdapServiceToken`. The plugin has not been released yet, so no published contract changes.
