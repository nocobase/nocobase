---
'@nocobase/app-plugin-authentication': minor
---

Let an application declare which sign-in methods its sign-in page renders with `authentication({ signInMethods })`. The Authentication settings page then lists those under the name the application configured, such as LDAP's `ldap.label`, and marks an enabled method the sign-in page does not show. A method can also give its entry's default name (`entryTitle`), and the page shows the id to declare beside a method it marks as not shown.
