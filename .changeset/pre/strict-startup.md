---
'@nocobase/app-server': patch
'@nocobase/queue': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Add opt-in strict startup verification that propagates job import failures and exits development and production processes on startup failure.
