---
'@nocobase/app-plugin-department': patch
---

Size the department member list's columns by their content and keep the Head and Disabled badges on the name's line. A selected department's list no longer repeats that department on every row; members who also belong elsewhere show their other departments, which `GET /api/departments/members` now returns as `otherAssignments`.
