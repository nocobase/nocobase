---
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-scheduler': patch
---

Remove the back link above a storage's and a scheduled task's details, which repeated the way back in the page header. An open task is now named in the header's breadcrumb, whose Schedules level, or the back arrow on a phone, returns to the task list; a storage or task that cannot be found keeps its link back to the list.
