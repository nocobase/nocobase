---
'@nocobase/app-plugin-authorization': patch
---

Fix creating or saving a system API key after selecting every permission: the permission table no longer offers a system key actions limited to related records, and a newly selected action is saved with the data scope the table shows.
