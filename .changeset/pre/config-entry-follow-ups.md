---
'@nocobase/app-server': patch
'@nocobase/app-client': patch
'@nocobase/app-plugin-config': patch
'@nocobase/app-skills': patch
---

Fix named configuration entries: replacing an entry with another type no longer fails on a field an environment variable sets for the old type, an unset `mailers.default` is no longer reported as a secret, and mailer validation names the field at fault, such as `mailers.system.host`. On System settings › Application configuration, changing an entry's type clears the previous check's errors, a state filter combined with a search still finds an entry by its type's title, a field that refers to an empty group says to add an entry there first, and the entry cards' Add button no longer competes with the restart banner. Custom variant forms also receive `keepsSecret`, `shadowed` and `sealed`, and a field registration's `undefined` property no longer erases a lower-priority title or description.
