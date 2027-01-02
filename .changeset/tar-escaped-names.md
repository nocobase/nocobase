---
'@nocobase/tar': patch
---

Return the real file name for archive entries that the system tar prints with escapes, such as names with a recent emoji, or any non-ASCII name when `LC_CTYPE` is not an installed locale. An application backup no longer fails when a stored file has such a name.
