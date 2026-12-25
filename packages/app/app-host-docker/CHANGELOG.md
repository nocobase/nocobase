# @nocobase/app-host-docker

## 3.0.0-beta.2

### Patch Changes

- 71dbb67: Remove circular imports in the CLI and app host, share CLI response error handling, and remove unused Docker archive readers.
- Updated dependencies [2632174]
- Updated dependencies [71dbb67]
- Updated dependencies [4e47726]
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-host@3.0.0-beta.3

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [94a6905]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-host@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.9

### Patch Changes

- 2a91b6b: Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

  Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.

- Updated dependencies [2a91b6b]
  - @nocobase/app-host@0.1.0-beta.34

## 0.1.0-beta.8

### Patch Changes

- 0e168e9: Keep the App's container and its published configuration when a restart, restore or deployment fails: a Docker container that comes back unhealthy is stopped and kept so the previous configuration can start it again, and a published configuration file and its backups survive a failed restore. Configuration publishes and reloads over the Host's IPC channel are acknowledged at once instead of timing out after 30 seconds, counted revisions are always newer than a deployment id used as a revision, a restart an App asks for runs once per runtime and never restarts the runtime that replaced it, and rollback logs no longer carry configuration error details.
- 975ab9d: Publish a running App's configuration safely: `publishAppConfig(appId, content, { revision, mode })` has the App check the configuration first and refuses invalid content, older revisions or, in `live-only` mode, changes that need a restart, all without changing the file or the App. It then replaces the file in place with the last three versions kept as backups, puts the previous file back when the reload fails or the publish cannot be recorded, and answers a result with the applied, pending and overridden paths instead of the reload result (which stays as `changedNamespaces`). Issues and status errors carry paths with a fixed message, never the App's own text, which may quote values; an App whose preview does not classify changes is refused in `live-only` mode, and one that cannot preview at all is refused before anything is written. A publish without a revision keeps the App's revision. A deployment of the same revision, such as after a Host restart, keeps the published configuration, also when the App then fails to start, and a backup runs with a copy of the configuration and records its revision as `configRevision`; a restore with a deployment carrying other configuration, inline or in a named file, is refused with `BACKUP_CONFIG_MISMATCH` before the App stops, and the restore command, the App deployed after it and a retry from the restored checkpoint run with the configuration that was checked, read once and kept as a copy for the retry, rather than one published since or a named file changed meanwhile; a retry whose copy is missing or changed, or whose earlier checkpoint recorded no configuration for a deployment that names a file, does not start the App (`RESTORE_CONFIG_MISSING`, `BACKUP_CONFIG_MISMATCH`). `getAppConfigStatus(appId)` reports where an App's configuration stands without values, `restartApp(appId, { reason })` logs why, and an in-process App can ask its Host to restart it through `scope.restartOrchestrator`. `describeHost()` reports the `configPublish: 2`, `configStatus` and `appRestart` capabilities, and each backend reports `liveConfigReload` (Docker: false). The App configuration's `preview()` now also answers which paths would apply at once, wait for a restart or are overridden.
- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [83ea715]
- Updated dependencies [0e168e9]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/app-host@0.1.0-beta.31
  - @nocobase/logging@0.1.0-beta.9

## 0.1.0-beta.7

### Minor Changes

- c6b8a62: Add a managed Host request that purges an application's business data while keeping its backup records and archives.

### Patch Changes

- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [c6b8a62]
  - @nocobase/app-host@0.1.0-beta.28

## 0.1.0-beta.6

### Minor Changes

- 63100e7: Back up and restore Apps on a managed Host with their own backup commands, deduplicated by operation ID: in-process Apps through a child process of the Host and Docker Apps through one-off containers on their image and volumes, with both backends reporting the backup capability. A restore refuses an incomplete backup, another release or an archive that does not verify before it stops the App, and is not repeated once its data is back; a restore that fails or is cancelled after that keeps the record that its data was restored.

### Patch Changes

- Updated dependencies [fcc0c18]
- Updated dependencies [63100e7]
  - @nocobase/app-server@5.0.0-beta.11
  - @nocobase/app-host@0.1.0-beta.27

## 0.1.0-beta.5

### Patch Changes

- dd0a34f: Keep fresh production installations on patched argparse 1 and ansi-regex 5 releases. Upgrading argparse within its compatible major removes the vulnerable Lodash 3 dependency without forcing Lodash across major versions.
- Updated dependencies [6102557]
  - @nocobase/app-host@0.1.0-beta.23
  - @nocobase/app-server@5.0.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-host@0.1.0-beta.19

## 0.1.0-beta.3

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-host@0.1.0-beta.18

## 0.1.0-beta.2

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-host@0.1.0-beta.17
  - @nocobase/app-server@3.0.0-beta.0

## 0.1.0-beta.1

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-host@0.1.0-beta.15
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/logging@0.1.0-beta.7

## 0.1.0-beta.0

### Minor Changes

- 37c8d20: Add `@nocobase/app-host-docker`, the Docker backend of the App Host: an `external-service` backend that runs each App's release image, pulled by digest from a registry, in a container of its own, with a health-gated start-first switch and hardened isolation, on-demand start, idle stop and dormancy through the Host's registry, and containers that keep running and are adopted again when the Host restarts. The Host's listener is the Apps' ingress, by path or by host name, and an App's deployment environment variables reach its container. The backend connects to the local Docker Engine the way the `docker` CLI does (`DOCKER_HOST`, else the current Docker context, else the default socket). It ships the `app-host-docker` executable, a managed Host with this backend only, so the Docker credentials never share a process with in-process App code.

### Patch Changes

- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
  - @nocobase/app-host@0.1.0-beta.14
  - @nocobase/app-server@2.0.0-beta.1

## 0.0.1

### Patch Changes

- Add the Docker activation backend for the App Host.
