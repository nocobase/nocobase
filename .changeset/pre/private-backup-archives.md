---
'@nocobase/backup': patch
---

Use native tar and parallel gzip (`pigz`) when available to speed up backup creation and extraction, and check the supplied SHA-256 digest before extracting a backup. The speedup was measured with GNU tar and `pigz`; with plain `gzip` or the Node fallback, creating and extracting a backup can be slower than before. Reading a backup now keeps a private temporary copy of the archive, so restore and verification need free temporary space for one extra compressed copy.
