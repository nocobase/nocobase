---
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-in-app": patch
---

Fix installation and rollback on SQL Server by rebuilding the notification and inbox indexes around timestamp conversions. This edits released migrations 202609130001 and 202609180001 because SQL Server could not complete them or reach a later fix. Installations that already applied them will see checksum warnings on the next `nocobase db apply`. Run `nocobase db repair` to clear the warnings without rerunning the migrations.
