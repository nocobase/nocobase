# @nocobase/app-plugin-auth-ldap

## 3.0.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 36fda9c: Sign in with directories that demand a client certificate (mutual TLS), such as Google Workspace Secure LDAP: configure `tls.cert` and `tls.key` (secret, `LDAP_TLS_KEY`), with `tls.passphrase` for an encrypted key, and the connection test tells when the server wants a certificate or refuses the one presented.
- 2dbf444: Add optional LDAP and Microsoft Active Directory sign-in with configurable TLS, directory account provisioning, group-based permission sets, and an administrator connection test.

### Patch Changes

- 842d227: Compare group DNs exactly, refuse malformed ranged memberships, keep `providerId` apart from other sign-in methods, refuse configuration reloads the running application cannot apply, report ambiguous group mappings and simple-bind refusals in the connection test, count its rate limit in a fixed one-minute window shared by instances that share a caching store, and suggest user names for the configured directory type.
- 218da73: Show the LDAP tab under its configured name (`ldap.label`, `ldap.labels`), or "LDAP" as the tab does without one, in what the Authentication settings page says the sign-in page shows, and document declaring the tab with `authentication({ signInMethods: ['ldap'] })`.
- 6b96db6: Write LDAP sign-ins through the authentication plugin's `Auth.withTransaction()`, and refuse a sign-in whose profile update a user hook declines instead of failing after the commit. The service's construction options (`AuthLdapServiceOptions`, including `writes`) are no longer exported: the provider builds the service, and other code resolves it with `authLdapServiceToken`. The plugin has not been released yet, so no published contract changes.
- Updated dependencies [b8bc80f]
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
- Updated dependencies [9fcbd08]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [a2cc867]
- Updated dependencies [2f0b273]
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [9432400]
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [87aa522]
- Updated dependencies [78ef556]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [c86221c]
- Updated dependencies [5e0c017]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [90fffb1]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9fcbd08]
- Updated dependencies [b8f2103]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/db@1.0.0-beta.34

## 0.0.1

### Patch Changes

- Add the initial plugin scaffold.
