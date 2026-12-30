---
'@nocobase/app-plugin-auth-ldap': minor
'@nocobase/app-plugin-user-sync': minor
---

Sync the users and departments of an LDAP directory or Microsoft Active Directory. With the user sync plugin in the application, System settings › User sync offers the source type LDAP / Active Directory, which uses an LDAP authenticator or a connection of its own.

- Organizational units become departments, and everybody belongs to the unit their entry is in. People are recognized by the same external ID as when they sign in, so syncing and signing in lead to the same user.
- The directory is read in pages. A server limit, a lost connection or a wrong base DN stops the sync with its reason and changes nothing.
- The user sync plugin stays an optional peer of the LDAP plugin. An application without it builds, starts and signs in as before.
- For source plugins, `UserSyncField` takes `onlyFor` for an option that only applies to users or to departments, and a connection form of its own also receives `fields`, `problems`, `savedSecrets` and `lockedFields`. The page no longer lists problems below such a form, so the form shows them next to its fields.
- Sync history no longer counts records as sources in Chinese, and a setting filled in from the connection no longer keeps the message that it is missing.
