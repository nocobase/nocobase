---
'@nocobase/tar': patch
'@nocobase/app-installer': patch
---

Read release archives in one pass inside the calling process, inflating with pigz when it is installed and with Node's zlib otherwise, so no second Node.js process is started, and skip the full entry list when only selected files are needed.
