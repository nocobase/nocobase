---
name: nocobase-drive
description: Configure and use file storage with @nocobase/drive in NocoBase 3 applications, including local filesystem, S3-compatible storage, native Aliyun OSS, storage types added by plugins, and custom driver factories. Use when changing drive configuration, storage credentials, file operations, or storage URLs, or when recording which disk holds a file. File Repository collections and upload permissions belong to the File plugin.
---

# File storage with NocoBase Drive

Use `@nocobase/drive` for storage operations. It wraps Flydrive with application configuration and a native Aliyun OSS driver. Choose the relevant reference before changing a disk:

| Storage                                               | Driver           | Read                                                                      |
| ----------------------------------------------------- | ---------------- | ------------------------------------------------------------------------- |
| A local or mounted filesystem                         | `fs`             | [Filesystem configuration, paths, and URLs](references/fs.md)             |
| Amazon S3 or an S3-compatible service                 | `s3`             | [S3 configuration, credentials, and ACLs](references/s3.md)               |
| Native Aliyun OSS with access keys or an ECS RAM role | `oss`            | [OSS configuration, credentials, and networking](references/oss.md)       |
| Another storage type, managed like the built-in ones  | From a plugin    | [Drivers from plugins](references/custom-drivers.md#drivers-from-plugins) |
| One disk that only the application's code configures  | Factory function | [Custom driver factories](references/custom-drivers.md)                   |

## Configuration and application integration

Configure `default` and `disks` in `server/config/drive.ts`; `config.yml` can override serializable object options. A disk name is the key in `disks`, while `driver` selects an implementation: `fs`, `s3`, `oss`, or a driver a plugin registers. An unknown driver fails when the disk is first used rather than becoming an S3 disk. `parseDriveDiskConfig(disk)` validates a serializable disk of a built-in driver with the rules that driver applies; pass the application's driver registry as the second argument to accept drivers from plugins too. It and `DriveDiskConfigError` are also exported from the browser-safe `@nocobase/drive/validate` entry, so a settings form can check a disk before saving it. For example, `local: { driver: 'fs', ... }` is selected by `drive.use('local')`. `default` must name an entry in `disks`. Objects and synchronous factories can coexist.

Use `defineDriveConfig` from `@nocobase/app-server/drive` in the application's configuration factory to enable runtime edits. The Default template protects `local`. Pass additional disk names as the second argument, for example `{ protected: ['archive'] }`. A protected disk cannot be replaced or removed at runtime, and only its `maxFileSizeMb` can change. With a writable store, preview changes to `drive.disks.<name>` and `drive.default` with `pnpm nocobase config set --target store --dry-run`. Stored filesystem disks must use `storage/uploads` or a subdirectory, relative to the application's storage volume. Use deployment configuration for other locations.

Changes saved in the configuration store apply without a restart: at once on the instance that saved them, and on the others when they are notified or at their next poll. Edits to `server/config/drive.ts` and `config.yml` still need a restart. Administrators change the store on **System settings › Data & files › File storage**, which the File plugin provides. That page tries a disk by writing, reading, linking and deleting a temporary file before it saves the change, so prefer it, or its API, for adding a disk and switching the default one. `config set` checks the settings but does not contact the storage. The File plugin's Skill describes what the page allows for each disk and when a disk cannot be deleted.

Keep the application's existing `DriveProvider` and import `driveManagerToken` from `@nocobase/app-server/drive`. In server code that already has an application instance:

```ts
import { driveManagerToken } from '@nocobase/app-server/drive';

const drive = app.container.resolve(driveManagerToken);
const disk = drive.use();

await disk.put('reports/example.txt', 'Example report');
const contents = await disk.get('reports/example.txt');
```

Use `drive.use(name)` to select another disk. Pass storage keys relative to that disk, such as `reports/example.txt`; do not pass an absolute filesystem path, a URL, or a pre-encoded key. The manager creates disks on first use and caches successful creation until the disk's settings change. Resolve the shared manager instead of constructing one per request.

## Disks change while the application runs

An administrator can add a disk, change one or switch the default at any time. Code that stores files follows these rules:

- Call `drive.use()` for each operation or transfer. Do not keep a `Disk`, the name of the default disk or a copy of `config.get('drive')` in a service field or a module variable. A `Disk` you already hold keeps the settings it was created with, so a transfer in progress finishes with them.
- Store the name of the disk with every file record, and read, link and delete the file on that disk, never on the current default. Changing the default moves no files.
- Open the disk a record names with `await drive.useRecorded(record.disk)`. Another instance may have added that disk a moment ago; `useRecorded()` then reloads the configuration once before it fails. Call it outside a database transaction.
- `use()` throws when the disk does not exist or its settings are incomplete. Let the affected operation fail with a clear error, and do not resolve a disk while the application starts, so an unusable disk does not stop everything else.

```ts
// Read the name of the current default for each file, not once at startup.
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, contents);
await repository.create({
  values: { key, disk: name, size: Buffer.byteLength(contents) },
});

// Later, possibly after the default disk has changed:
const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

Tell the application which disks a feature needs, so that they cannot be deleted from under it:

- A configuration field that holds a disk name declares `references: 'drive.disks'` in its `defineAppConfig` fields, for example `fields: { disk: { type: 'string', references: 'drive.disks' } }`. Field paths are relative to the configuration section, so a nested field is `'artifacts.disk'`. A disk named there cannot be deleted.
- A feature that stores files registers its Collection with the File plugin's `registerUsage()`. A disk is protected while the feature writes new files to it or its records name it. The Collection needs a `disk` field with the disk's name and a `size` field in bytes.

File Repository selects these same disks by name. Use the installed File plugin for file records, Repository upload/download operations, and their permissions. Direct Drive operations do not create File Repository records or perform its authorization checks. Changing the default disk does not move stored objects or rewrite existing records.

## Boundaries and verification

`visibility` does not itself guarantee HTTP access or isolation. Filesystem serving and object storage policies determine actual access; generating a public URL does not grant permission to a private object. Read the selected driver's URL behavior before exposing a link.

Storage passed to another process, such as the `host.artifact` disk of a standalone Host, needs serializable configuration of a built-in driver: `fs`, `s3` or `oss`. A custom factory cannot be passed on.

For standalone use, call `prepareDriveStorage(config)` before `createDriveManager(config)` when filesystem directory preparation is needed. The application Provider already performs preparation. Tests can supply `createDriveManager(config, { fakes: { location } })` and use Flydrive's `fake()`/`restore()`; fakes verify application behavior without proving remote credentials, ACLs, or network access.

Verify a configuration change with a write, read or streamed download, and deletion under a disposable key. Check public or signed links from the intended client's network when the feature uses them. Report whether verification used local storage, fakes, or the real remote service. For custom drivers, also verify lazy creation and repeated use through the shared manager.

## Per-disk file upload limits

Set `drive.disks.<name>.maxFileSizeMb` to a positive integer in MiB, default 20. Invalid values on any disk, including unused disks, fail application startup. The framework validates these limits for every application during configuration loading. `getUploadLimit(name?)` returns the selected disk’s `{ maxFileSizeMb }`; consumers calculate bytes at their boundary. `DEFAULT_FILE_UPLOAD_LIMIT` and the browser-safe `@nocobase/drive/upload-limits` entry provide the shared default. Custom factory functions may declare the same optional property. Issue, comment and Agent conversation attachments enforce these limits. File Repository upload routes follow the same limit unless an exposure sets its own `maxSize`; direct Drive operations keep their own limits. A limit saved in the configuration store applies to the next upload, and pages show it after a reload. Increase the reverse proxy body limit to allow the multipart envelope.
