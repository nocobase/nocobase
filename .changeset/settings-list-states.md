---
'@nocobase/app-plugin-agents': minor
'@nocobase/app-plugin-api-keys': minor
'@nocobase/app-plugin-approvals': minor
'@nocobase/app-plugin-authorization': minor
'@nocobase/app-plugin-department': minor
'@nocobase/app-plugin-file': minor
'@nocobase/app-plugin-foundation': minor
'@nocobase/app-plugin-mail': minor
'@nocobase/app-plugin-notification': minor
'@nocobase/app-plugin-scheduler': minor
'@nocobase/app-template-default': minor
---

Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.
