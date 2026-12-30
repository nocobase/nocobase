---
name: nocobase-drive
description: Configure and use file storage with @nocobase/drive in NocoBase 3 applications, including local filesystem, S3-compatible storage, native Aliyun OSS, and custom driver factories. Use when changing drive configuration, storage credentials, file operations, or storage URLs. File Repository collections and upload permissions belong to the File plugin.
---

# File storage with NocoBase Drive

Use `@nocobase/drive` for storage operations. It wraps Flydrive with application configuration and a native Aliyun OSS driver. Choose the relevant reference before changing a disk:

| Storage                                               | Driver           | Read                                                                |
| ----------------------------------------------------- | ---------------- | ------------------------------------------------------------------- |
| A local or mounted filesystem                         | `fs`             | [Filesystem configuration, paths, and URLs](references/fs.md)       |
| Amazon S3 or an S3-compatible service                 | `s3`             | [S3 configuration, credentials, and ACLs](references/s3.md)         |
| Native Aliyun OSS with access keys or an ECS RAM role | `oss`            | [OSS configuration, credentials, and networking](references/oss.md) |
| An application-owned or third-party Flydrive driver   | Factory function | [Custom driver factories](references/custom-drivers.md)             |

## Configuration and application integration

Configure `default` and `disks` in `server/config/drive.ts`; `config.yml` can override serializable object options. A disk name is the key in `disks`, while `driver` selects an implementation: `fs`, `s3` or `oss`. Any other value fails when the disk is first used rather than becoming an S3 disk. `parseDriveDiskConfig()` validates a serializable disk of any of the three drivers with the rules its driver applies. It and `DriveDiskConfigError` are also exported from the browser-safe `@nocobase/drive/validate` entry, so a settings form can check a disk before saving it. For example, `local: { driver: 'fs', ... }` is selected by `drive.use('local')`. `default` must name an entry in `disks`. Objects and synchronous factories can coexist; no separate `services` configuration or driver registry is required.

Use `defineDriveConfig` from `@nocobase/app-server/drive` in the application's configuration factory to enable runtime edits. The Default template protects `local`. Pass additional disk names as the second argument, for example `{ protected: ['archive'] }`. A protected disk cannot be replaced or removed at runtime, and only its `maxFileSizeMb` can change. With a writable store, preview changes to `drive.disks.<name>` and `drive.default` with `pnpm nocobase config set --target store --dry-run`. Stored filesystem disks must use `storage/uploads` or a subdirectory, relative to the application's storage volume. Use deployment configuration for other locations. Changes take effect on restart.

Keep the application's existing `DriveProvider` and import `driveManagerToken` from `@nocobase/app-server/drive`. In server code that already has an application instance:

```ts
import { driveManagerToken } from '@nocobase/app-server/drive';

const drive = app.container.resolve(driveManagerToken);
const disk = drive.use();

await disk.put('reports/example.txt', 'Example report');
const contents = await disk.get('reports/example.txt');
```

Use `drive.use(name)` to select another disk. Pass storage keys relative to that disk, such as `reports/example.txt`; do not pass an absolute filesystem path, a URL, or a pre-encoded key. The manager creates disks on first use and caches successful creation. Resolve the shared manager instead of constructing one per request.

File Repository selects these same disks by name. Use the installed File plugin for file records, Repository upload/download operations, and their permissions. Direct Drive operations do not create File Repository records or perform its authorization checks. Changing the default disk does not move stored objects or rewrite existing records.

## Boundaries and verification

`visibility` does not itself guarantee HTTP access or isolation. Filesystem serving and object storage policies determine actual access; generating a public URL does not grant permission to a private object. Read the selected driver's URL behavior before exposing a link.

Release artifact storage needs serializable configuration. Custom factories are rejected when selected by `releases.artifact.disk`. Named artifact references currently accept private `fs` and `s3` objects; use the complete OSS object directly under `releases.artifact` or `host.artifact` for OSS, as the OSS guide describes.

For standalone use, call `prepareDriveStorage(config)` before `createDriveManager(config)` when filesystem directory preparation is needed. The application Provider already performs preparation. Tests can supply `createDriveManager(config, { fakes: { location } })` and use Flydrive's `fake()`/`restore()`; fakes verify application behavior without proving remote credentials, ACLs, or network access.

Verify a configuration change with a write, read or streamed download, and deletion under a disposable key. Check public or signed links from the intended client's network when the feature uses them. Report whether verification used local storage, fakes, or the real remote service. For custom drivers, also verify lazy creation and repeated use through the shared manager.

## Per-disk file upload limits

Set `drive.disks.<name>.maxFileSizeMb` to a positive integer in MiB, default 20. Invalid values on any disk, including unused disks, fail application startup. The framework validates these limits for every application during configuration loading. `getUploadLimit(name?)` returns the selected disk’s `{ maxFileSizeMb }`; consumers calculate bytes at their boundary. `DEFAULT_FILE_UPLOAD_LIMIT` and the browser-safe `@nocobase/drive/upload-limits` entry provide the shared default. Custom factory functions may declare the same optional property. Issue, comment and Agent conversation attachments enforce these limits. File Repository upload routes follow the same limit unless an exposure sets its own `maxSize`; direct Drive operations keep their own limits. Restart after changing deployment configuration, and increase the reverse proxy body limit to allow the multipart envelope.
