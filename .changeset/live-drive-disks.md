---
'@nocobase/drive': minor
'@nocobase/app-server': minor
'@nocobase/app-plugin-file': patch
'@nocobase/app-plugin-config': patch
'@nocobase/app-plugin-agents': patch
'@nocobase/app-plugin-knowledge': patch
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-plugin-mail': patch
---

Apply file storage disks without a restart. Adding, changing or removing a disk, or choosing another default disk, takes effect at once, and uploads and downloads that have started finish on the disk they began with. The Drive manager gains `useRecorded(disk)`, which reloads the configuration once when a stored file names a disk another instance has just added, and `update(config)`.

Brand images and skill files now remember the disk that holds them, so they stay readable after the default disk changes. Files stored by an earlier release are given the disk in use when the application first starts after the upgrade: start it once before changing the default disk or `agents.skills.disk`. Mail attachments, brand images and skill files are listed on the file storage page, and `knowledge.disk` and `agents.skills.disk` count as references to a disk.

`@nocobase/app-plugin-config` and `@nocobase/app-plugin-mail` now need `@nocobase/app-plugin-file` installed.
