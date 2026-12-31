---
'@nocobase/jobs': patch
'@nocobase/app-plugin-scheduler': patch
---

Remove obsolete Scheduler 1.x rules before consumption so missed schedules no longer log missing-handler errors after an upgrade.
