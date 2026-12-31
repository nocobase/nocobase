# File App Plugin

`@nocobase/app-plugin-file` provides file repositories, multipart uploads, stable content URLs. Server services reuse the application's Database and Drive managers; Client services reuse its API Client.

- Register `./server` and the `./client` factory to provide the two Repository managers.
- To omit the storage management endpoints, register `createFileServerPlugin({ storageManagementRoutes: false })` from `@nocobase/app-plugin-file/server`. File repositories and application-owned attachment routes remain available. The default export enables them.
- Declare business collections and expose their operations with `defineFileRepositoryApiRoutes()`.
- Install the `@nocobase/file-component-ui` UI Library block for editable upload, list, thumbnail, and preview UI.
- Declare each feature that stores files with `registerUsage()` so the file storage settings page lists it.
- Use [app-plugin-file-example](../../examples/app-plugin-file-example/README.md) for the runnable attachments example.

Start with the [Agent integration Skill](skills/nocobase-app-plugin-file/SKILL.md). The [manual](docs/README.md) explains the API and current limitations. The plugin owns no collection or migration; its one page is the file storage settings page described below.

Trusted server callers can pass their outermost `DatabaseConnection` as `repository(collection, { transaction, disk, accessPath, policy })` to include uploaded metadata in the same transaction as a business write. Let upload errors roll back that transaction. Uploaded objects are removed on rollback after checking through the root connection that no committed row owns them; a failed verification retains the objects and reports a transaction callback warning. Normal uploads without `transaction` keep their existing independent commit behavior.

This replaces the old File backend and client protocol. `createFileRoute`, `FilesClient`, access-token routes, inventory settings, and runtime component exports have been removed. Installed UI Library copies need to adopt `ClientFileRepository` and the new `FileRecord` fields. Existing business tables are not migrated automatically. The separate File Repository package is removed; its exported manager and route-helper names remain available from this package.

DOCX, XLSX, and PPTX render locally in the browser using lazily loaded `@silurus/ooxml` viewers and the existing `FileRecord.contentUrl`; file content is not sent to a third-party preview service. Same-origin requests use the App session, while cross-origin URLs require CORS and omit credentials. Failed downloads or rendering fall back to the download action. Legacy DOC/XLS/PPT and OpenDocument files retain the Office Online fallback, which requires an internet-accessible URL and cannot use the App session.

Issue, comment and Agent conversation attachment uploads use `drive.disks.<name>.maxFileSizeMb` (positive integer MiB, default 20) and return 413 `FILE_TOO_LARGE` with the configured limit when exceeded. The runtime embeds sanitized `drive.uploadLimits` in the page’s public configuration; the Client provider reads it synchronously without a network request and `useFileUploadLimit(disk?)` reads the selected disk's policy. Storage paths and credentials are never published. Restart and reload after configuration changes, and raise reverse proxy body limits to allow the multipart envelope.

General File Repository uploads retain caller-owned size policies and their existing public request-body limits.

## Storage directories

`disk` selects a configured Drive storage backend or bucket. `storagePrefix` selects the object directory inside that disk. `accessPath` independently selects the application's public content route; changing it does not change object keys.

Set `storagePrefix` in each server-side `defineFileRepositoryApiRoutes({ repositories: [...] })` exposure or in `manager.repository(collection, { disk, storagePrefix, accessPath, policy })`. For example, after creating the three file collections with the required columns, use the following exposures with the application's existing `filePolicy` and authentication middleware. Configure the `business` disk once for the shared OBS bucket (or another supported Drive backend):

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';

const routes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      name: 'contracts',
      collection: 'contract_files',
      disk: 'business',
      storagePrefix: 'contracts',
      accessPath: '/uploads/contracts',
      policy: filePolicy,
      actions: { uploadOne: {}, uploadMany: {} },
    },
    {
      name: 'avatars',
      collection: 'avatar_files',
      disk: 'business',
      storagePrefix: 'avatars',
      accessPath: '/uploads/avatars',
      policy: filePolicy,
      actions: { uploadOne: {} },
    },
    {
      name: 'receipts',
      collection: 'receipt_files',
      disk: 'business',
      storagePrefix: 'expenses/receipts',
      accessPath: '/uploads/receipts',
      policy: filePolicy,
      actions: { uploadOne: {}, uploadMany: {} },
    },
  ],
});
```

The resulting keys are `contracts/<uuid>.<ext>`, `avatars/<uuid>.<ext>` and `expenses/receipts/<uuid>.<ext>`. Omit `storagePrefix` to retain `objects/<uuid>.<ext>`; set it to `''` for `<uuid>.<ext>` at the disk root. Filenames remain server-generated UUIDs with the existing extension rules, including no dot for extensionless files.

Configuration removes overall leading/trailing whitespace, removes leading/trailing `/`, and collapses repeated `/`. Each nonempty directory segment accepts only ASCII letters, digits, dots, underscores and hyphens. `.` and `..` segments, whitespace inside segments, backslashes, other characters and control characters (including tabs/newlines, even at the edges) are rejected before storage access. Whitespace-only or slash-only prefixes normalize to the root. Keys always use `/`, independently of the operating system.

This is static, trusted server configuration, never an upload body or query parameter; callbacks for dates, tenants or business records are unsupported. Persisted records retain their complete `key`. Changing the prefix affects subsequent uploads only, and the content route then serves only keys under the new prefix, so content URLs of files stored under the old prefix answer 404 until their objects are moved and the records' `key` updated together. The Server repository's storage URLs, failure cleanup and transaction rollback keep using each actual key. Directory separation provides no authorization; retain the application's access checks. The [Agent Skill](skills/nocobase-app-plugin-file/SKILL.md#storage-directories) includes the same integration contract.

## File storage settings and file usages

The plugin adds **System settings › Data & files › File storage** at `/settings/file-storage`. It shows the disks the application's `drive` configuration declares (type, a location summary, visibility, max file size, whether it is the default, whether its configuration is complete, and where each setting comes from), the features that store files with how many files each holds, and a check that writes, reads, links and deletes a temporary file under the disk's `nocobase-check/` directory. For someone who may check, opening the page checks every completely configured disk that has no result yet, once. With the `configure` grant and a writable configuration store, the page also adds, changes, restores and deletes disks and chooses the default one; a change takes effect at once and is saved only after the storage passed the check with it. Existing files are never moved, and there is no global file browser. The tab and the open disk live in the query string (`?tab=usages`, `?disk=local`), so an application replaces the whole page with one `routeComponentOverrides` entry for the `fileStorage` route.

`page:settings.fileStorage/access` opens the page. Grant `fileStorage/read` to view storage, `fileStorage/check` to run checks and the sensitive `fileStorage/configure` to change disks. Each API requires only its own operation. Without the authentication and authorization plugins the routes are not registered.

| Route                                     | Grant                            | Answer                                                                          |
| ----------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------- |
| `GET /api/file/storage`                   | `resource:fileStorage/read`      | `{ defaultDisk, configuration, canCheck, disks, usages }`                       |
| `POST /api/file/disks/{disk}/check`       | `resource:fileStorage/check`     | `{ disk, ok, checkedAt, steps: [{ step, status, detail, reason, errorName }] }` |
| `POST /api/file/disks/check`              | `resource:fileStorage/configure` | The same check, of settings that are not saved                                  |
| `POST /api/file/disks`                    | `resource:fileStorage/configure` | `{ disk, revision, check, takesEffect }`                                        |
| `PATCH /api/file/disks/{disk}`            | `resource:fileStorage/configure` | The same; `{ restore: true }` returns to the deployment's settings              |
| `PUT /api/file/storage/default`           | `resource:fileStorage/configure` | The same                                                                        |
| `DELETE /api/file/disks/{disk}?revision=` | `resource:fileStorage/configure` | `204`                                                                           |

Every change carries the `configuration.revision` it was made from and answers `409 CONFIG_REVISION_CONFLICT` when someone saved first. A disk's `driver` and the fields its driver lists as immutable (`location` for `fs`; `bucket` and `region` for `s3` and `oss`) cannot change. Of a built-in disk, such as `local`, only `maxFileSizeMb` can. A local disk added here is kept in `storage/uploads/<name>`, which may not overlap another disk's directory. Changing a disk that holds files also reads one of them, and only a private disk can be the default. Another disk may switch between private and public, which does not update the permissions of files already stored; the public address of a local disk is dropped, or ignored when the deployment sets it, once the disk is private. The default disk cannot become public, whether by a change or by restoring the settings of the deployment. A disk cannot be deleted while it is built in, comes from the application's code or `config.yml`, is the default, is named by another setting, or a feature stores files on it; `management` in the answer of `GET /api/file/storage` says what each disk allows and why not. Secrets are only ever answered as whether they are set.

When changing, adding or clearing an S3 endpoint or OSS custom domain, supply both access key fields again to test or save the settings. This does not apply to server roles, deployment restores or changes to the S3 public download URL.

Responses are built field by field: they never contain credentials, secrets, endpoint user information or an absolute path on the server; a local directory is shown relative to the application directory, and one outside it is only flagged. A failed step reports a fixed `reason` (`CONFIG_INCOMPLETE`, `WRITE_FAILED`, `READ_FAILED`, `CONTENT_MISMATCH`, `URL_FAILED`, `DELETE_FAILED`, `DISK_UNAVAILABLE`, `EXISTING_FILE_UNREADABLE`, `EXISTING_FILES_UNKNOWN`) and, as `errorName`, the error's name or code when it is a known one, otherwise `null`; never its message. The server log records the same reason and code, not the raw error. A disk whose configuration is incomplete, such as an `s3` disk without a bucket, is not contacted. Each step fails with `TimeoutError` after 15 seconds; a check of a disk that is already being checked on the instance waits for that check instead of starting another; every check is recorded in the audit log, a check of a saved disk with that disk as its target and a check of settings that are not saved without a target; and a `DELETE_FAILED` step names the temporary key left behind. Every response carries `Cache-Control: private, no-store`. Each setting's `sources` entry, including `sources.urls` for how files are downloaded, is `store` for a value saved on the settings page, `config` for one from config.yml, a deployment file or the environment, `code` for the application's code, and `default` for Drive's own default. A feature's `stats` count the records on the disk it uses now, and `stats.disks` breaks the Collection down by every disk its records name, so files left on a previous default disk stay visible. The latest check of each disk is kept in memory on the instance that ran it and is forgotten on restart and when the disk's settings change, on whichever instance; with several instances only the instance that answered is checked.

A plugin or application declares each feature that stores files from a service provider's `boot()`:

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

if (this.app.container.has(serverFileRepositoryManagerToken))
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'invoices.files', // unique across the application
    title: {
      key: 'fileUsage',
      ns: '@acme/app-plugin-invoices',
      defaultValue: 'Invoice files',
    },
    plugin: '@acme/app-plugin-invoices',
    collection: 'invoiceFiles',
    disk: { default: true }, // or { name: 'archive' }, or { config: 'invoices.disk' }
    download: 'authenticated', // or 'public'
  });
```

`disk` is the disk new files go to: a fixed name, the default disk (`drive.default`), or the disk a configuration key names, falling back to the default disk when the key is empty. It is resolved on every read, so changing `drive.default` moves the features that follow it at once. `download` is `authenticated` when files are served only through the plugin's own routes that check permission, and `public` when anyone holding the URL can download them. Every exposure of `defineFileRepositoryApiRoutes()` registers itself, named after the exposure, with its fixed disk and `download: 'public'`. Registering an id again for the same Collection replaces it; an id already registered for another Collection throws. The page counts each feature's records and sums their `size` with one aggregate query per feature, in parallel; a feature whose count fails shows no figures without affecting the others.

A feature whose records keep the object's key elsewhere than in `key` declares `objectKey: { field, prefix }`, so changed disk settings can be tried on its files.

`manager.describeUsages()` returns every registered feature with its resolved disk, for checks such as a cluster readiness check looking for features that keep files on a local disk; when it returns none, new files go to `drive.default`.

### Storage types from plugins

A plugin adds a type of storage without changing this package or `@nocobase/drive`. It describes the driver once, declares its configuration, and registers the driver when it starts:

```ts
import {
  defineDriveDriverVariant,
  driveDriversToken,
  type DriveDriverDefinition,
} from '@nocobase/app-server/drive';

export const webdav: DriveDriverDefinition<WebdavDisk> = {
  driver: 'webdav',
  label: { ns: '@acme/app-plugin-webdav', key: 'label', defaultValue: 'WebDAV' },
  parse: parseWebdavDisk, // throws DriveDiskConfigError naming the field
  createDriver: (disk) => new WebdavDriver(disk), // a Flydrive driver
  immutableFields: ['url'],
  // Called for incomplete disks too, so a missing or invalid address must not throw.
  describeLocation: ({ url }) =>
    url && URL.canParse(url) ? { summary: new URL(url).host } : {},
  fields: [
    { path: 'url', type: 'string', label: 'Address', required: true },
    { path: 'password', type: 'string', label: 'Password', secret: true },
  ],
};

// server plugin
defineServerPlugin({
  // ...
  requiredConfigSections: ['drive'],
  configVariants: [defineDriveDriverVariant(webdav)],
});

// server provider
override async boot(): Promise<void> {
  this.remove = this.app.container.resolve(driveDriversToken).register(webdav);
}
override async shutdown(): Promise<void> {
  this.remove?.();
}
```

The page builds the form from `fields`. A field with `formOnly` is a choice the form alone knows, such as S3's between access keys and the server's IAM role: it decides which fields are asked for through their `when`, and is never part of the entry or sent to the API. To show an icon or a form of its own, the plugin's client provider registers `{ driver, icon, settingsForm }` with `clientDriveDriversToken` from `@nocobase/app-plugin-file/client`; `settingsForm` loads a component with `DiskSettingsFormProps`, and the dialog keeps validating, testing and saving.

## Local disk usage

`manager.localDiskUsage()` reports whether the Drive's default disk uses the `fs` driver and which file Collections hold at least one record on an `fs` disk. It returns `{ connection, collection }` pairs and lists unreadable connections in `uncheckedConnections`. It finds file Collections by the nine file fields recorded in Collection metadata. Create the Collection with `createCollection()` in a migration or use `alterCollection()` to add the missing fields and their metadata. Tables created with native SQL and existing tables in external databases are outside the check unless their file fields are recorded in Collection metadata. Usage registration is optional. When metadata points to a physical table that has been removed, the check skips that Collection and continues on the same connection.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject file --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject file fileStorage fileGetStorage`. The application loads its copy in place of the original.

Pages: `fileStorage`.

File repository operations, uploads and content URLs are generated from the application’s file exposure configuration. Change them at the `defineFileRepositoryRoutes` declaration in your application.
