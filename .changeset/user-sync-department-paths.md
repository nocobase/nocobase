---
'@nocobase/app-plugin-user-sync': patch
---

Keep the source path recorded for a synced department up to date when the department, or one above it, is renamed or moved in the source. Before, the record kept the path of the first sync. It is written together with the departments, so a sync that cannot write them leaves it as it was, and a path that did not change is not written again.
