---
"@nocobase/app-plugin-notification": patch
"@nocobase/app-plugin-notification-in-app": patch
---

Fix installation and rollback on SQL Server by rebuilding the notification and inbox indexes around timestamp conversions. This edits released migrations 202609130001 and 202609180001 because SQL Server could not complete them or reach a later fix.

On any database, applications that already ran either migration will see a checksum mismatch for that migration. Completed migrations stay applied. Fresh installations need no checksum repair.

- **Application startup and `nocobase db apply`** warn and continue by default. With `onChecksumMismatch: 'error'`, the migration run stops. Review all changes with `nocobase db repair --dry-run`, then run `nocobase db repair` to update the recorded checksums without rerunning migrations. Retry any blocked operation.
- **`app-installer upgrade`** stops during preflight with `CHECKSUM_REPAIR_REQUIRED`, even with `--yes`. The running application and database remain unchanged. Review every migration and seed in the repair plan. If all changes are expected, repeat the same upgrade command once with `--repair-checksums <token>`, replacing `<token>` with the value from that preflight. After backup, the installer rechecks the plan and repairs the approved checksums before applying pending migrations.
