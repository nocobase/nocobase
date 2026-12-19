---
'@nocobase/app-plugin-authorization': patch
---

Fix the permission editor's checkboxes for a module or group: they show as fully checked once every operation they can turn on is on, including modules with only sensitive or high-risk operations, and a second click turns the group off again; high-risk operations still need their own confirmation. The risk warnings of Users now belong to Assign roles and Delete, so viewing users no longer shows the role-assignment warning and deleting users explains its own risk.
