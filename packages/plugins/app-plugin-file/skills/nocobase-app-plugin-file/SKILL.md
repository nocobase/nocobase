---
name: nocobase-app-plugin-file
description: Add file collections, uploads with server-configured storage directories, downloads, DOCX/XLSX/PPTX previews, business attachments, and editable UI Library file components to a NocoBase 3 App using the public File Repository services.
---

# Add files to an App

Use `@nocobase/app-plugin-file/server` and `@nocobase/app-plugin-file/client`. The plugin provides Repository managers, service tokens, and route helpers. The UI Library provides `@nocobase/file-component-ui`. The App or business plugin owns collections, migrations, Drive configuration, resource routes, permissions, and pages; the plugin's own page is the file storage settings page, where every feature declared with `registerUsage()` is listed.

Inspect the App's existing registrations, migrations, disks, and resources first. Register the Server default export and the Client default factory before consumers, using the App's plugin lifecycle commands. The core does not create collections or routes.

To omit the endpoints that show, check and change storage, register `createFileServerPlugin({ storageManagementRoutes: false })` from `@nocobase/app-plugin-file/server`. File repositories and application-owned attachment routes remain available. The default export enables all of them.

## Find and reuse the preview UI first

Inspect `client/extensions/nocobase-file-component-ui/` before writing upload or preview components. Current Default templates preinstall this application-owned UI Library source and its client dependencies; older applications and other templates may not. Import from its `index.ts`, not from plugin-internal paths. Registering the plugin supplies services and translations; it does not automatically install or upgrade the copied UI.

| Format                                               | UI Library preview                | Content access                                                                 |
| ---------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------ |
| DOCX / XLSX / PPTX                                   | Local `@silurus/ooxml` viewer     | Same-origin session credentials; no public URL or third-party service required |
| Raster image / PDF / text / Markdown / audio / video | Built-in preview components       | See the content access rules below                                             |
| Legacy DOC / XLS / PPT and OpenDocument              | Office Online fallback            | Internet-accessible absolute URL; cannot use the App session                   |
| Unsupported or unsafe active content                 | Explanation and optional download | Download still requires permission                                             |

To show a record's files as thumbnails and chips, or take uploads beside a form or a comment, install the UI Library's `attachment-list` component (`yes n | pnpm exec shadcn add @nocobase/attachment-list`; its example is `@nocobase/attachment-list-demo`), map file records to `AttachmentFile`, and open `FilePreviewDialog` from its `onPreview`. For custom attachment lists, uploads or business associations, reuse `FilePreviewDialog` with file records and `contentUrl`; it requires no repository prop. Extend the existing UI or add the necessary content adapter rather than reimplementing format detection and dropping supported formats. A DOCX download fallback indicates a request/rendering failure or an outdated/custom component, not that the plugin lacks DOCX support. Report the actual failure and preserve its evidence.

If the installed package, synchronized Skill and copied UI disagree, inspect the resolved plugin version, run `pnpm nocobase skills sync` to refresh guidance, and reconcile the UI source separately. Skills synchronization does not upgrade UI Library copies.

## Work incrementally

- Use standard File Repository routes, the Client File Repository and UI Library components for new attachment features. Save associations through the existing business API, whether standard CRUD or custom routes; do not migrate working business routes just to add files.
- Extend existing services, middleware, response adapters or installed UI components where needed. A necessary compatibility handler should delegate to File Repository; do not rebuild upload, storage and metadata handling with Drive or replace the whole CRUD stack.
- Inspect the App's registration, collection, disk and business save path together. Reuse what works; do not ask the user to choose an implementation or repeatedly explore source when the documented contract suffices.
- Verify one small upload → metadata query → content download before building UI. Then wire the returned IDs into the existing save/detail flow. Retain uploaded IDs if the business save fails, and run the affected checks after edits stabilize.

The following business example uses collection `invoice_files`, resource `invoiceAttachments`, connection `main`, and disk `local`. Adapt these to the App.

## Collection

Create an App-owned, self-contained migration under `database/main/migrations/` with a unique name matching its filename. Replace `main` with the target connection when needed:

```ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202609080001_create_invoice_files',
  async up({ builder }) {
    await builder.createCollection('invoice_files', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.text('key').notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('invoice_files');
  },
});
export default migration;
```

The fields are fixed; mapping is unsupported. The primary key must accept a 36-character UUID, string fields accept string/char/text, size accepts integer/bigInt, and timestamps accept datetime/datetimeTz. Apply with the App's migration command. Never import a live collection schema from a migration.

Runtime code that selects or checks the full column set imports `FILE_COLUMNS` (and its element type `FileColumn`) from `@nocobase/app-plugin-file/server` instead of copying the list, for example `select: (s) => s.fields(...FILE_COLUMNS)`. A migration still spells its columns out as above, because importing the list would let a later release change an already applied migration.

Upload generates the ID and storage key, normalizes the filename/extension, validates stored size, and supplies timestamps. Extra required columns need defaults because upload accepts no business values. `contentUrl` is derived, never persisted. Save returned file IDs through an App-owned relation or link table when submitting the business form; upload and form submission are separate commits.

## API routes

Declare in the App or business plugin's Server routes module and merge both returned contributions into its existing routes:

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';

const fileRoutes: ReturnType<typeof defineFileRepositoryApiRoutes> =
  defineFileRepositoryApiRoutes({
    repositories: [
      {
        name: 'invoiceAttachments',
        collection: 'invoice_files',
        connection: 'main',
        disk: 'local',
        storagePrefix: 'invoices',
        accessPath: '/uploads/invoices',
        accessMode: 'stream',
        policy: {
          read: {
            scope: true,
            fields: [
              'id',
              'filename',
              'ext',
              'mimeType',
              'size',
              'createdAt',
              'updatedAt',
            ],
          },
          create: { scope: true },
          update: false,
          delete: { scope: true },
        },
        actions: {
          findMany: { maxLimit: 100 },
          findOne: {},
          deleteOne: {},
          uploadOne: {},
          uploadMany: { maxFiles: 10 },
        },
      },
    ],
  });
export default fileRoutes;
```

`name` is the Client resource; `collection` defaults to name, `connection` to the database default, and `accessPath` to `/uploads/<name>`. Disk is required. Content paths contain static alphanumeric, underscore or hyphen segments, start with `/`, and have no trailing slash.

Only declared POST `/api/<name>/<action>` operations are exposed; `name` is a camelCase path segment such as `invoiceAttachments`. Ordinary actions are `findMany/findOne/count/exists/aggregate/groupBy/createOne/updateOne/deleteOne`. There are no createMany/updateMany/deleteMany HTTP actions.

Every exposed action appears in the application's API document at `/api/swagger/docs` (JSON at `/api/swagger`), under the exposure's name as its tag with operationIds such as `invoiceAttachmentsFindMany` and `invoiceAttachmentsUploadOne`. The upload operations are documented as `multipart/form-data` with their `maxSize`, `201` result and `400`/`403`/`413`/`415` errors; read it there rather than guessing a request shape. The content route under `accessPath` is outside `/api` and is not in the document.

`policy` is required and governs every action of the exposure, uploads included. It is a Repository Policy: `read`, `create`, `update` and `delete`, each `true`, `false`, or a rule node. A node that is `false` refuses that operation; a node with no `fields` accepts no caller-supplied field, which is what a metadata `createOne` needs before it will accept anything. Pass a function of the principal — `policy: (principal) => ({ ... })` — together with a `principal(context)` resolver to scope rows to the caller; without a principal the request is refused with 403.

An upload supplies no caller fields, so it binds a Policy derived from this one: the `create` scope and defaults are inherited and the field allowlist is replaced by the file columns. `create: false` therefore forbids uploading as well as creating metadata — decided, with the principal, before the body limit, the content type or the multipart body is read, so a refused upload answers `403 WRITE_FORBIDDEN` (domain `app`) and stores nothing — and a `create.defaults` of `{ ownerId }` is stamped onto uploaded rows — which is what keeps an uploaded file inside the same scope `findMany` reads. The content route under `accessPath` is the exception: it is public and this Policy does not reach it.

Content is GET `<accessPath>/<uuid>.<ext>` outside `/api`, omitting the dot when extensionless. It serves a record only when its `disk` is the exposure's disk and its `key` is exactly `<storagePrefix>/<uuid>.<ext>` (`<uuid>.<ext>` for the root), so a record written through a broad create or update Policy cannot read other files on the disk. Stream returns full bytes as an attachment. Redirect sends a five-minute signed URL only on an S3 or OSS disk, public objects included, where the URL makes the storage answer with `Content-Disposition: attachment`, after checking that the object exists; on a local disk or a custom driver it streams the file like stream mode, so an uploaded page never runs on a storage origin. A missing object answers 404 in both modes.

These are public routes. For restricted files, register App-owned authentication and authorization on the paths each contribution owns before mounting it — `/<name>/<action>` per exposed API action, `<accessPath>/*` for content. Never `router.use('*', ...)` in a contribution router: contributions share the mounted router, so it also guards the SPA and every contribution mounted after yours. Check the operation and record/parent-record access; a login page, private disk, Client filter or Policy field allowlist is not authentication. Add scoped middleware and principal-based Policy to the generated routes first. If an existing contract needs an adapter, extend that module using the public Server manager and retain its authorization checks; missing built-in authentication alone is not a reason to replace the routes. Never trust browser-supplied ownership.

## Storage directories

Use the File Repository's public configuration to choose directories; do not bypass it with Drive calls or edit plugin source. `disk` selects the configured storage backend/bucket, `storagePrefix` selects a directory inside it, and `accessPath` selects the independent application content URL. Add `storagePrefix` to each Server route exposure and use the same value in direct `manager.repository()` options for that business repository. The `invoices` example above writes `invoices/<uuid>.<ext>` while its URLs remain `/uploads/invoices/<uuid>.<ext>`.

For contracts, avatars and expense receipts in one bucket, configure a single Drive disk named `business`, create these three App-owned collections using the required file columns, and merge these contributions into the Server routes. Supply the application's existing file Policy and protect API and content paths as described above; directory names do not enforce permissions:

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';
import type { RepositoryPolicy } from '@nocobase/db';

export function businessFileRoutes(
  policy: RepositoryPolicy,
): ReturnType<typeof defineFileRepositoryApiRoutes> {
  return defineFileRepositoryApiRoutes({
    repositories: [
      {
        name: 'contracts',
        collection: 'contract_files',
        disk: 'business',
        storagePrefix: 'contracts',
        accessPath: '/uploads/contracts',
        policy,
        actions: { uploadOne: {}, uploadMany: {} },
      },
      {
        name: 'avatars',
        collection: 'avatar_files',
        disk: 'business',
        storagePrefix: 'avatars',
        accessPath: '/uploads/avatars',
        policy,
        actions: { uploadOne: {} },
      },
      {
        name: 'receipts',
        collection: 'receipt_files',
        disk: 'business',
        storagePrefix: 'expenses/receipts',
        accessPath: '/uploads/receipts',
        policy,
        actions: { uploadOne: {}, uploadMany: {} },
      },
    ],
  });
}
```

Both public Server entry points normalize and validate the prefix before using storage. Omitted/`undefined` means `objects`; `''` means the disk root. Overall leading/trailing whitespace and leading/trailing slashes are removed, and repeated `/` separators are collapsed. Whitespace-only and slash-only values normalize to root. Directory segments accept only ASCII letters, digits, dots, underscores and hyphens. Reject `.` or `..` segments, whitespace inside segments, backslashes and other characters. Control characters (U+0000–U+001F and U+007F–U+009F, including tabs/newlines at either edge) are rejected before trimming. Keys use `/` on every operating system; filenames remain UUIDs with the existing extension rule.

`storagePrefix` is static, trusted Server configuration. Never copy it from request body/query fields or allow a client to choose an arbitrary path. Date/tenant/record callbacks are not supported. The Client repository and upload inputs have no storage path option. Continue using ordinary uploads so the plugin creates metadata and cleans up actual keys on failure or transaction rollback.

File records save the complete `key`. Changing `storagePrefix` affects new uploads only, and the content route then serves only keys under the new prefix: move old objects and update their records' `key` together, or keep the prefix. The Server repository's `getStorageUrl()` still uses each record's own disk/key. Test default, nested and root uploads, invalid configuration, content access after changing configuration, and actual-key cleanup.

## Server and Client services

Resolve the original token from the current App container after registration; in a ServiceProvider use `this.app.container`. Do not create another database, Drive manager, or API Client.

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

const manager = container.resolve(serverFileRepositoryManagerToken);
const files = manager.repository('invoice_files', {
  connection: 'main',
  disk: 'local',
  storagePrefix: 'invoices',
  accessPath: '/uploads/invoices',
  // Only the upload path binds this; the Repository itself is unrestricted,
  // as a db.repository() call is.
  policy: { read: true, create: true, update: false, delete: false },
});
const { record } = await files.uploadOne({ file });
const url = files.getUrl(record);
```

Server repository() takes the exact logical name from createCollection, not its physical table name (for example, crmAccountFiles is not crm_account_files), and requires disk/accessPath matching its routes. getUrl is synchronous and App-local; getStorageUrl asynchronously uses the record's disk/key to obtain a public or signed storage URL. Neither queries the database. Direct Server CRUD does not decorate URLs; uploads do.

A trusted server write can pass its outermost `DatabaseConnection` as `transaction` in these repository options. Uploaded rows then commit with the business write. Let errors propagate to roll back that transaction; rollback verifies ownership through the root connection before deleting uploaded objects. If ownership verification fails, objects are retained and a transaction callback warning is reported. Do not pass a savepoint connection or catch an upload error and commit the enclosing write. HTTP uploads remain independent commits and accept no transaction from the client.

Client code resolves `clientFileRepositoryManagerToken` and calls `manager.repository('invoiceAttachments')` with the resource name. It reuses apiClientToken, session and base URL; do not pass disk/connection/accessPath.

```ts
const { record } = await files.uploadOne({ file });
const batch = await files.uploadMany({ files: Array.from(input.files ?? []) });
const rows = await files.findMany({ limit: 20 });
await files.deleteOne({ filter: { id: record.id } });
```

Inputs are a native File or a nonempty File array. Results are `{ record, createdTargets, version? }` and `{ createdCount, records }`. Upload already creates metadata. Client uploads accept an optional second `{ signal }` argument; abort does not undo a server commit. Use returned contentUrl directly: HTTP already adds the host prefix, such as `/main`. Both the read Policy and custom selects must retain `id`, `ext`, `filename`, `mimeType`, `size`, `createdAt` and `updatedAt` when their results feed UI Library UI. `id` and `ext` derive `contentUrl`; the remaining fields support thumbnails, preview selection and component refresh. Verify queried records, not only the immediate upload response. Storage `disk` and `key` need not be exposed to read-only UI.

## UI Library components

The UI Library block carries its own `locales/`. Merge them into application locales before application overrides. Its components use the current namespace and label overrides take precedence. Plugin registration supplies repository services; it does not install UI.

Reuse the preinstalled directory when present. For an application without it, materialize `component-ui` from a NocoBase source workspace into the target application:

```bash
pnpm exec shadcn add @nocobase/file-component-ui
```

Run the command from a consuming application. In this source repository, copy the files declared by `ui-library/registry/file/registry.json` to their targets and retain workspace dependency ranges. For upgrades, merge changes with the existing application copy. The block adds no route or permissions; keep existing customized primitives.

Default already declares the viewer. For an application installing the source or upgrading an older copy, add the OOXML viewer from the target App directory if missing:

```bash
pnpm add -D --save-exact @silurus/ooxml@0.85.1
```

The viewer belongs in the App's `devDependencies`: Vite compiles this application-owned client source. UI Library item `dependencies` describes the installation recipe, while a plugin's published runtime Client imports belong in that plugin's `peerDependencies`. Do not move this viewer into server `dependencies` or add it as a plugin peer solely for copied UI Library source. Merge the block's locale resources into the application namespace. Merge UI Library upgrades with App customizations instead of overwriting installed source.

Use a version of `@nocobase/dev-config` whose `createAppViteConfig` excludes `@silurus/ooxml` from dependency prebundling. For an older shared preset or custom Vite configuration, merge this entry into the existing configuration and preserve other exclusions:

```ts
optimizeDeps: {
  exclude: ['@silurus/ooxml'],
},
```

Restart the development server after changing the configuration. This exclusion preserves the viewer's `import.meta.url`-relative WASM paths during development; verify the parser WASM requests in both development and the served production build.

Compose inside the started App's React context:

```tsx
import { useMemo, useState, type ReactElement } from 'react';
import { useService } from '@nocobase/app-client';
import {
  clientFileRepositoryManagerToken,
  type FileRecord,
} from '@nocobase/app-plugin-file/client';
import {
  FileUploadField,
  FileList,
} from '#extensions/nocobase-file-component-ui/index';

export function InvoiceAttachments(): ReactElement {
  const manager = useService(clientFileRepositoryManagerToken);
  const repository = useMemo(
    () => manager.repository('invoiceAttachments'),
    [manager],
  );
  const [value, setValue] = useState<readonly FileRecord[]>([]);
  const [error, setError] = useState('');
  return (
    <>
      <FileUploadField
        repository={repository}
        value={value}
        onChange={setValue}
        multiple
        onError={(cause) => setError(cause.message)}
      />
      <FileList files={value} onError={(cause) => setError(cause.message)} />
      {error && <p role='alert'>{error}</p>}
    </>
  );
}
```

FileUploadField takes a repository and controlled value/onChange; onStatusChange reports idle/uploading/error so forms can prevent incomplete submissions. Accept/maxSize/maxFiles are UI checks. removeOnDelete calls deleteOne, deleting metadata only; otherwise removal unlinks the selection. Read-only FileList, FileThumbnail, FilePreviewField and FilePreviewDialog use contentUrl without a repository prop. Import UI types from the installed recipe. Supply translated labels and adapt App-owned source as needed.

### Preview and content access

Preview supports safe raster images, PDF, text/Markdown and audio/video. HTML/SVG/XML previews and unsafe URL schemes are rejected. PDF is fetched and embedded as a same-origin `blob:` retyped to `application/pdf`, and an HTML or XML response is refused; the browser's own PDF viewer renders it, so a browser without one downloads it instead. DOCX, XLSX and PPTX use lazily loaded `@silurus/ooxml` viewers to render locally from `FileRecord.contentUrl`; their content is not sent to a third-party preview service. Legacy DOC/XLS/PPT and OpenDocument formats use Office Online, which requires an internet-accessible absolute URL and cannot use the App session.

OOXML, PDF and text fetches use same-origin credentials. An App-owned content route protected by same-origin session cookies can therefore serve restricted previews, provided it checks the caller's record access. Cross-origin fetches omit credentials and require CORS; an external cookie-protected URL is not supported by this default path. The Repository API client's Bearer token is not automatically attached to content fetches.

For Bearer-only content authorization, adapt the installed UI Library source in the App. Add an authenticated content loader to the OOXML fetch path and `PreviewBody`'s PDF/text fetches, and adapt download and media/image paths as needed. Resolve authentication through the App's supported client/session services and send credentials only to the trusted content endpoint. Do not put tokens in `contentUrl`. If the adapter creates blob URLs, keep an App-owned trusted URL set, pass it to the relevant `resolveSafeFileUrl` calls, and revoke URLs when replaced or unmounted. Merely assigning a `blob:` URL to `FileRecord.contentUrl` is insufficient: the default components reject untrusted blob URLs.

OOXML request or rendering failure displays an error and, when downloads are enabled, a download action. `download={false}` removes that action. This is not a second preview service or a guarantee that downloading the same inaccessible URL will succeed.

## Verify and handle failures

Verify upload → query → contentUrl → identical downloaded bytes, including batch upload, resource aliases and host prefixes. After materialization run the consuming App's typecheck/build and exercise upload, cancel/retry, remove, download and preview. Restricted files need anonymous, forbidden-user and permitted-user tests against both API and content routes. Inspectors check registration only.

For preview integration or changes, verify each of PDF/DOCX/XLSX/PPTX with real files in development and a served production build. Check relative same-origin URLs, an authorized and unauthorized session, cross-origin CORS success/failure, failed requests and invalid documents, and `download={false}`. Close or switch files while loading and after a failure: pending requests must abort, viewers must be destroyed, and the next file must render without stale state. Verify PDF in a headed browser: previewing and paging a PDF must keep the top-level URL and the session. In a headless browser without a PDF viewer, a download or an `about:blank` tab is a browser limitation: record the browser and its mode and retry headed before reporting a component defect. A login redirect points to the content route or the session. Unit mocks and a successful build do not establish document rendering fidelity.

- Without `maxSize`, HTTP uploads follow the exposure disk's `drive.disks.<disk>.maxFileSizeMb` (default 20 MiB) for every file, read per request, and refuse a larger file with 413 `FILE_TOO_LARGE`; a batch carries at most `uploadMany.maxFiles` files (default 20, else 400 `TOO_MANY_FILES`). An explicit `maxSize` replaces the disk's limit with that many bytes per file; the body may then hold `maxFiles` files of that size plus a 16 KiB envelope per file (413 `BODY_TOO_LARGE`). Direct Server uploads have no HTTP limit; UI maxSize checks an individual file. The Client supplies the multipart boundary.
- Upload failures use the standard `/api` error body with domain `file`; branch on `error.reason` (`ApiClientError.reason` in the Client), never on `message`. A successful upload answers 201.
- BODY_TOO_LARGE (413) and UNSUPPORTED_MEDIA_TYPE (415): reduce request size or adjust route limits; send `multipart/form-data`. INVALID_MULTIPART/INVALID_FILE/INVALID_FILES (400): send native File values and a nonempty batch. PRINCIPAL_REQUIRED (403): a Policy function needs a resolved principal.
- INVALID_FILE_COLLECTION: first compare the migration name, route collection and Server repository argument; then await collections.get(logicalName) and check the active connection and generated metadata. SQLite physical text does not imply a broken datetime definition. Fix the specific lookup, metadata or schema problem and retry the same upload; do not bypass File Repository. Use a new migration for corrections to already-merged history.
- STORAGE_URL_UNAVAILABLE (503): configure a capable disk or stream mode.
- FILE_COMMIT_UNCERTAIN / FILE_CLEANUP_FAILED: reconcile database records and stored objects before retrying; uploads have no idempotency key.

There is no built-in route authentication, row ACL, Range/206, ETag, conditional download, resumable upload, physical cleanup, content sniffing or malware scan. Metadata deletion retains objects; cancelled forms may leave unlinked files. Implement the policies required by the business, including referenced-file deletion and orphan cleanup.

## Per-disk upload limits

Issue, comment and Agent conversation attachments check `drive.disks.<name>.maxFileSizeMb` (positive integer MiB, default 20) using the shared `assertFileUploadSize` helper before writing bytes. Oversized attachments return 413 `FILE_TOO_LARGE` in domain `file`, with `maxFileSizeMb` metadata. File Repository upload routes follow the same disk limit unless an exposure sets `maxSize`; direct Server callers retain their own size policies.

The runtime embeds sanitized `drive.uploadLimits` in the page's public configuration, exposing only disk names and numeric limits. The Client provider reads it synchronously, with no startup request. `useFileUploadLimit(disk?)` reads that snapshot, or returns the default 20 MiB when there is no application context or published snapshot. A limit saved on the file storage page or in the configuration store applies to the next upload, and a page shows it after a reload; no restart is needed. Raise reverse proxy request-body limits to allow the multipart envelope.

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

The count reads two fields by name: `disk`, the name of the disk that holds the file, and `size`, in bytes. Give the Collection both, fill `disk` when the file is written, and backfill older rows in the migration that adds it: a record without `disk` is not counted and does not protect its disk. Register `title` with a key in the plugin's client locales, which is where the page translates it.

Prevent a disk from being deleted while something needs it:

| What needs the disk                         | What to declare                                               | Reported reason                 |
| ------------------------------------------- | ------------------------------------------------------------- | ------------------------------- |
| A setting names it                          | `references: 'drive.disks'` on the field in `defineAppConfig` | `referenced`, with the settings |
| A feature writes its new files there        | `registerUsage()` with the matching `disk`                    | `written`                       |
| Files recorded by a feature are still there | The same registration, with `disk` stored on every record     | `hasFiles`                      |

When a feature's count fails, every disk that nothing else protects reports `unknown` and is not deletable either.

### Storage types from plugins

A plugin can add a type of storage that administrators manage on the same page. The `nocobase-drive` Skill describes the driver definition, its configuration variant and its registration. This plugin adds the client part: a client provider registers `{ driver, icon, settingsForm }` with `clientDriveDriversToken` from `@nocobase/app-plugin-file/client` to show an icon or a form of its own. `settingsForm` loads a component with `DiskSettingsFormProps`, and the dialog keeps validating, testing and saving. Without it, the page builds the form from the driver's `fields`.

### Verify runtime changes

Do this in the running application, without restarting it: upload a file, add a disk, make it the default, upload another file, and download both. The first must still come from its original disk. Then confirm that neither disk can be deleted while its file is recorded.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject file --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject file fileStorage fileGetStorage`. The application loads its copy in place of the original.

Pages: `fileStorage`.

File repository operations, uploads and content URLs are generated from the application’s file exposure configuration. Change them at the `defineFileRepositoryApiRoutes` declaration in your application.
