---
'@nocobase/app-plugin-user-sync': patch
---

A sync that is being reviewed or previewed is no longer started again when the permissions of the administrator are refreshed or the connection is restored. The choices stay, and the sync can still be confirmed. Before, the page replaced its own sync, so confirming failed with "started a new sync" and the choices were lost.
