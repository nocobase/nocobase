---
'@nocobase/app-server': patch
'@nocobase/app-cli': patch
---

A named configuration entry whose name ends in a word such as `key`, `token`, `secret` or `password`, for example the authenticator `api-key` or `corp-token`, is no longer treated as a secret as a whole. Its settings are listed, changed and deleted like those of any other entry, and only its secret fields are masked and sealed.
