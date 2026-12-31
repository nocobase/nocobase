# NocoBase Audit

`@nocobase/audit` provides request auditing, route declarations, and event delivery. The application supplies this package as a production dependency. The official application templates include its provider and the built-in `file` driver. An application assembled separately with `@nocobase/app-server` can add `AuditProvider` from `@nocobase/audit/runtime` with `app.addServiceProvider(AuditProvider)` in its server composition root. Add it after the other providers and runtime contributions so its transports close before the services they use. Register `defineAuditConfig()` from `@nocobase/audit` in the application config factories. Plugins that import its route declarations or service token declare a peer dependency on `@nocobase/audit`.

## Configuration

Add the `audit` section to the application's `config.yml`:

```yaml
audit:
  retentionDays: 180
  captureBody: false
  redact:
    fields:
      - identityNumber
    paths:
      - profile.mobile
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
```

Set the default retention to an integer from 7 through 3650 days with `audit.retentionDays` (default 180) or `AUDIT_RETENTION_DAYS`. Only this audit setting accepts runtime store writes. Readers see the new value on their next configuration read. To enforce a deployment baseline, add `locked: [audit.retentionDays]` under `config` in `config.yml`. Capture, masking and destinations remain deployment settings and require a restart.

An application without destinations collects no audit events. With at least one destination, `audit.enabled` defaults to `true` and the app records explicitly declared operations. `audit.enabled: false` disables collection and delivery. `audit.autoDetect` defaults to `false`. Enable it to also record documented POST, PATCH, PUT, and DELETE operations that have an operation ID and are visible in the API document. An explicit `describeAudit(false)` excludes a route. A route whose `describeRoute()` hides it with a function is excluded only when the function returns `true` for the request; one that throws counts as hidden. A dynamic declaration that returns `undefined` leaves the route eligible for automatic detection. The audit provider reads generated Repository endpoint metadata before guards, records mutations, and excludes queries.

The app validates capture settings at startup. Restart it after changing them. Body capture requires an explicit `true` on the application or the route. An explicit `false` at either level always takes precedence. Leave both settings unset to collect events without request or response bodies. With body capture off, audit does not clone, read, or parse the bodies.

Use `redact: { fields: ['identityNumber'], paths: ['profile.mobile'] }` in app configuration or a route declaration. Fields match the name at any depth, ignoring case. Paths match from the root of each snapshot or structured target key, ignoring case. A named segment crosses array elements, as in `members.mobile`. An index such as `members.0.mobile` matches one position. Built-in credential masking and all additional rules apply before dispatch, and the rules of the application and of every declaration on a route add up.

Built-in masking hides a field whose name names a credential, such as `password`, `accessToken`, `privateKey`, `passphrase`, `pin`, `cvv`, `ssn` or `jwt`, using the same rule as the request log's query parameters. Only a field named exactly `code`, or a credential form such as `authCode` or `verificationCode`, is a code, so `statusCode`, `countryCode`, `orderCode` and `postalCode` keep their values; a business `state` field is kept as well, while `oauthState` is hidden. String values are masked only in formats with an unambiguous extent: a value containing the word `Bearer` or `Basic` followed by any non-space text, or a JSON Web Token, is replaced whole, including prose such as "Basic information", and in each `http` or `https` URL the user information, the query and fragment (replaced by `?[redacted]`) and the segment after `/hook/`, `/hooks/`, `/webhook/` or `/webhooks/` are hidden. This is defense in depth: name sensitive fields with `redact` rather than relying on free text being recognized.

A snapshot larger than 16 KB after redaction, or a body larger than 256 KB, is replaced by `{ "$auditTruncated": true }`, with `size` in bytes when it is known.

Audit uses `auth.advanced.ipAddress.trustedProxies` and `auth.advanced.ipAddress.ipAddressHeaders`. For a trusted socket peer, it tries the configured headers in order, defaulting to `X-Forwarded-For`, and walks each chain from right to left to its first untrusted address. Invalid proxy entries are skipped with a startup warning. An untrusted peer, an empty allowlist, or a chain with no usable client address results in the socket peer address.

### Rolling file output

The `path` sets a filename prefix. Use a `.jsonl` basename with letters, digits, underscores or hyphens before the extension. Relative paths must stay under application storage after resolving directory symlinks. Absolute paths are supported. The driver creates directories with mode `0700` and files with mode `0600` on POSIX, subject to the process umask. Use a private log directory owned exclusively by the application. Keep its parent paths out of the control of untrusted users and run the application with least privilege.

`rotating-file-stream` 4.0.0 appends JSON Lines and rolls segments by UTC date and size, independently of application logging. For `logs/audit.jsonl`, the first segment on November 26 UTC is `logs/audit.2026-11-26.000000.jsonl`. At startup the stream only considers the highest number for that date. A full segment advances the number. An incomplete tail triggers a warning and the next number, leaving the damaged segment in place until its retention period expires. Lower numbers stay archived on subsequent restarts. `maxFileSizeMB` defaults to 50 (50 × 1,048,576 bytes). A record that reaches or exceeds the limit stays whole in the current segment, and the stream then opens the next segment. Size and midnight rotation can leave an empty segment, even while the application is idle.

The library provides retention by count or total size. Audit uses the file's last modification time to keep each archive for at least the configured number of 24-hour days. At startup each file destination takes its own `options.retentionDays` or inherits `audit.retentionDays`. Restart to apply changes to open files. Both file options accept positive finite numbers. Cleanup runs in the background on startup and after rotation, including idle midnight rotation. It only removes expired, private regular files whose names match the target's prefix and segment format. It skips the current UTC day's segments, active files, links, other targets, and the legacy unsegmented file. Cleanup may occur after the retention threshold. Point readers at the new segmented names after upgrading. Configure each output path for one writer process and one application: each application's driver owns its streams, so two applications in one process, or two processes, writing to the same directory and prefix interleave segments and fail the byte-length check. Cleanup scans the directory at most once an hour and again after the UTC date changes. Destinations in that process that resolve to the same prefix share a stream and use the longest retention and smallest size limit registered while the output is open.

The library opens the path for append before audit checks that it is a regular file with one hard link and private POSIX permissions. This check is weaker than `O_NOFOLLOW`. For example, a symlink can cause the open to create an empty file outside the directory. The stream keeps its file handle open between writes. The directory and its parent paths must stay under trusted control while the handle is open.

Each shared stream takes one record at a time. A write settles after the stream callback and a byte-length check. The library hands bytes to the operating system without a disk sync. A failed or short write can leave an incomplete tail. Audit reports the failure, closes the stream, and recovers on a later write without replaying the failed record. The library can surface an idle rotation failure on the next write or during shutdown. The coordinator allows up to 64 pending writes per destination and uses a one-second delivery and shutdown deadline. Cancellation skips queued writes before submission. A submitted filesystem operation can finish after its deadline. Shutdown asks the stream to finish and waits for the handle and scheduled cleanup within the coordinator's deadline.

## Routes and transports

Audit events store the operation's declared name or its English default, with API summary and action as fallbacks. The name is independent of the request language. JSON Lines contains the event as recorded, including any `operationNameI18n` namespace and key.

The official templates contribute the lazy loader from `@nocobase/audit/locales` as a locales-only entry in their client plugin list. Custom applications can add the same entry with `defineClientPlugin({ packageName: '@nocobase/audit', locales: auditLocales })()` before client initialization. Installed business plugins provide their labels through their own locale contributions. Resolve `operationNameI18n` in the viewer's language, falling back to the stored `operationName`, then `action` for older events. The audit provider also registers the Repository labels on the server for localized exports.

Import `describeAudit` from `@nocobase/audit` and declare it alongside the route. Set an action, resource, and optional operation name for display. Use `target(context)` for identifiers available before guards and `resolveTargets(result, context)` for identifiers derived from a successful handler result. With body capture off, the resolver still receives the context and any in-process `value` the handler provides. Its `request` and `response` are then `undefined`. Even with capture on, content type or read and size bounds can make a JSON body unavailable. Use `auditRecordKey` to read optional values and return `undefined` when the target is unknown. Resolver errors leave the event with the pre-handler target, if available.

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

const auditCustomerCreation = describeAudit({
  action: 'customer.create',
  captureBody: true,
  redact: { fields: ['identityNumber'], paths: ['profile.mobile'] },
  resolveTargets: ({ response }) => {
    const id = auditRecordKey(response, 'data', 'id');
    return id === undefined ? undefined : { collection: 'customers', key: id };
  },
});
```

With the YAML example above, the application's `captureBody: false` keeps this route's bodies unavailable, and the resolver returns no target.

In a service provider's `register` or `boot`, resolve `auditServiceToken` and register the transport with `registerDriver({ name, createTransport })`. Configure each named destination under `audit.transports` with its driver and driver-specific options. The synchronous factory receives the options and `{ name, paths }`, with the application storage directory available as `paths.storageDir`. The transport implements `write(event, { signal })` and can implement `close()` to release resources. The application validates active destination names, drivers, and factory options at startup. The commercial audit plugin supplies the `database` driver, which can be configured alongside `file`.

The coordinator delivers independent copies of the sanitized event in parallel. It bounds pending writes, signals timeouts through `AbortSignal`, and invokes transport cleanup as part of shutdown. Failed writes, timeouts included, are logged per destination at most once a minute with the number that failed and the latest error code: a code such as `EACCES` or `TIMEOUT` when the driver's code has that machine-code shape, otherwise `UNKNOWN`, never the event or the error message. When a destination already has 64 pending writes, further events for it are dropped, and a warning with the number dropped is logged at most once a minute. Counts held back during a minute are reported when it ends or at shutdown.

With an active destination, the provider also records configuration updates and restarts made through the application's configuration (`resource: config`, `action: update` or `restart`) through the same redaction rules, with an `operationNameI18n` under `audit.operations.config`. Without one, or with `audit.enabled: false`, configuration changes keep their default application log entry.

Several `describeAudit()` declarations on one route combine: a setting a later declaration provides overrides the earlier one, a setting it leaves out keeps the earlier value, and their `redact` rules add up. A dynamic declaration that throws is reported and skipped, leaving the others in effect. With body capture on, a failed response is kept only when it is a standard error body (an HTTP status number as `code`, an upper-case `status` and `reason`, and a `domain`), and then only those four fields, never its message or details; the redaction rules and size limit still apply, except that the built-in rule does not hide the numeric `code`. Any other failed response body is left out, and a request body that the route rejected without reading is not waited for. A route served through a registered forwarded router records the actor and roles that its own context authorized. A transport failure leaves the HTTP response intact. Audit records the HTTP outcome after the handler runs, independently of the business transaction. A process failure can lose an event awaiting delivery.
