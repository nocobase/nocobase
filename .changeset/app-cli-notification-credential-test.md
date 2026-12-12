---
'@nocobase/app-cli': patch
---

The configuration command tests now check that `nocobase config get`, `nocobase config list` and `nocobase config store export` never show notification channel credentials in plain text; the published command is unchanged.
