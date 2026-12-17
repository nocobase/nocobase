---
'@nocobase/backup': patch
---

Use native tar and parallel gzip when available to speed up backup creation and extraction, and check the supplied SHA-256 digest before extracting a backup.
