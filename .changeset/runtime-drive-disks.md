---
'@nocobase/drive': minor
'@nocobase/app-server': minor
'@nocobase/app-plugin-file': minor
'@nocobase/app-plugin-config': patch
'@nocobase/app-plugin-agents': patch
---

Manage file storage in System settings. With the new sensitive permission File storage · Configure, an administrator adds, edits, tests and deletes disks, chooses the default disk and restores the settings of the deployment, without a restart. A change is saved only after the storage passed a write, read, link and delete check with it, and a disk that is in use cannot be deleted. A disk other than the default one can switch between private and public, after a warning about the files already on it. Of the built-in `local` disk only the maximum file size can change, and disks opened by the application's code stay read-only. Opening the page checks each completely configured disk that has no result yet, for someone who may check.

Plugins can add types of storage. `@nocobase/app-server/drive` exports `driveDriversToken`, the registry the built-in `fs`, `s3` and `oss` drivers now use too, and `defineDriveDriverVariant()`, which declares a driver's configuration. The settings page builds a driver's form from its `fields`, and a plugin may register an icon or a form of its own with `clientDriveDriversToken` from `@nocobase/app-plugin-file/client`.

`GET /api/file/storage` adds `configuration` and each disk's `management`, and reports a setting saved at runtime as `store` instead of `config`. In `dynamicEntries`, `protectedWritable` names the only fields of a protected entry that can change at runtime. `registerUsage()` accepts `objectKey` for a Collection that keeps its object keys outside a `key` column.
