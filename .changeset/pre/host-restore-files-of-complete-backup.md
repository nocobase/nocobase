---
'@nocobase/app-host': patch
---

Restore only the files of a complete backup with `filesOnly`, leaving the App's databases as they are, such as an external database that kept running after the backup was taken. The archive is still verified against those databases first; a files-only backup still cannot restore databases.
