---
'@nocobase/app-plugin-department': patch
---

Keep changes another server process saved to the department directory when the directory lock expires in a slow or paused process. The late save now rolls back completely and returns `LOCK_TIMEOUT` instead of overwriting them or leaving active assignments in deleted departments. The new `departmentDirectoryState` table is created on upgrade.
