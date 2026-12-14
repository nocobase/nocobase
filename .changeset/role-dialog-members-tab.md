---
'@nocobase/app-plugin-authorization': patch
---

New role opens a dialog again, like renaming, duplicating and deleting a role, and opens the new role once it is created; the `/settings/roles/create` address now opens that dialog over the role list. A role's Members are a tab beside its permission tabs instead of a separate switch above them, and are listed in a plain table, as compact cards on phones, with a lighter Check permissions link and Remove button and a note that member changes apply at once without touching unsaved permission changes. The role form's creation fields are deprecated and stay in its model, and a role form page ejected earlier opens the New role dialog from that address too and keeps its texts.
