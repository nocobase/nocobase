---
'@nocobase/app-installer': patch
'@nocobase/app-skills': patch
---

Document that a production installation needs its own initial administrator password: the authentication plugin's seed refuses to run without `users.initialAdmin` or with the example's `admin123` when `NODE_ENV=production`, so pass one with `--set-from-env users.initialAdmin.password=<VARIABLE>`.
