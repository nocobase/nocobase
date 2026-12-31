# @nocobase/app-daemon

## 3.0.0-beta.4

### Patch Changes

- 72de3a3: Report the same reclaimable file cache as App Host when monitoring remote Linux nodes.

## 3.0.0-beta.3

### Patch Changes

- ada81da: Keep remote backups until their original expiration when removing an instance with backup retention enabled. Update both Deployment and the node Daemon to use this feature.
- Updated dependencies [ada81da]
  - @nocobase/app-daemon-protocol@3.0.0-beta.3

## 3.0.0-beta.2

### Minor Changes

- ce9c313: Move an instance off a node that is offline by restoring one of its backups kept in platform storage on another node. The node must be disconnected from every server of the platform, and a move stops without switching if it reconnects first. The backup must be a complete, successful backup of the instance's current release and configuration that no other restore or move is using; an instance on an external database gets only its files back and keeps the database as it is. The move requires permission to restore the instance, waits for approval when a node requires it, holds the backup until it ends, including the cleanup of a failed move, and removes from the target only a copy it created there itself. Once the offline node reconnects, its old copy is stopped and its data and local backups are kept. Such a move always starts the instance on the target, so it refuses a request to keep it stopped, cannot be switched back, and it is refused on a target whose Daemon is too old to claim volumes, asking to upgrade that Daemon. Every move now also refuses a target node that keeps a data volume under the instance's ID, even one no instance uses there. A Daemon now creates an instance's volume for the move itself and refuses one already there, even one it has not reported yet; a failed move removes a volume only when the target created it for that move, also when the copy failed to start the first time, and keeps the volume on a node whose Daemon cannot prove it. A Main that cannot record accepting a Daemon's connection now drops it so the Daemon connects again, rather than serving a node other Mains take for offline, and drops it as well when it cannot renew that record before it would turn stale.
- 8fdbbf6: Restore cross-node moves while stopped and switch ownership once. Retry a failed start on the destination or submit another move. Old copies, including previously retained ones, are cleaned up automatically. Save node-only backups before upgrading and update the receiving Daemon before moving SQLite instances.

### Patch Changes

- 77a67e0: Require patched versions of the dependencies behind deployment package uploads, Daemon connections, OceanBase connections and application archives. New Professional and Enterprise applications also replace vulnerable versions of `fast-csv`, `unzipper`, `domutils` and `pdfjs-dist` requested by third-party packages.
- Updated dependencies [ce9c313]
- Updated dependencies [8fdbbf6]
  - @nocobase/app-daemon-protocol@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- b1c66ee: Verify the bundled Daemon's archive dependencies and recommend optional pigz on remote nodes.
- d994b1c: Start all commercial NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish the commercial application templates against the updated package versions.
- Updated dependencies [d994b1c]
  - @nocobase/app-daemon-protocol@3.0.0-beta.1

## 3.0.0-beta.0

## 0.2.0-beta.5

### Minor Changes

- a783632: Update a single remote Daemon from its node configuration and follow Main automatically after installing this release. Updates restart applications and default to a staggered schedule starting at 02:00 in the node's time zone. Set `update.auto: off` in the Daemon configuration to opt out. Older nodes need one local `nocobase-daemon update` first.
- 9cccf7a: Back up and restore instances on remote Daemon nodes, inspect available database tools, and optionally keep verified backup archives on a private platform disk.

### Patch Changes

- 2292f44: Move a proxied application between nodes, check database connectivity from a remote node, and keep the stopped source available for seven days.
- Updated dependencies [2292f44]
- Updated dependencies [a783632]
- Updated dependencies [9cccf7a]
  - @nocobase/app-daemon-protocol@0.2.0-beta.5

## 0.2.0-beta.4

### Minor Changes

- b96cf24: Report storage use for each remote instance on connection and every five minutes. Deployment now includes the latest byte count and collection time in instance lists and details.

### Patch Changes

- Updated dependencies [b96cf24]
  - @nocobase/app-daemon-protocol@0.2.0-beta.4

## 0.2.0-beta.3

### Minor Changes

- 61d7e86: Let authorized Deployment operators configure whether a local or remote node can stop idle applications to admit a new start.

  Local and remote node health also reports whether one additional cold start fits, the blocking resource, and remaining memory headroom.

- a808171: Support opt-in recycling on compatible remote Hosts and reconcile recovery results after a management disconnect. Keep the management connection open when reading application configuration status.

  Remote Hosts can restart after a hostname change or PID reuse and wait up to 30 seconds for the previous Host to release its volume. Before rollback, finish recovery, turn off automatic recycling and confirm **Off** on each connected node. If an earlier Main cannot restore tenants, restore the compatible Main to reconcile the node before retrying rollback.

### Patch Changes

- Updated dependencies [61d7e86]
- Updated dependencies [a808171]
  - @nocobase/app-daemon-protocol@0.2.0-beta.3

## 0.2.0-beta.2

### Minor Changes

- 1a5db97: Publish configuration changes the running application can take without a restart instead of redeploying it. When a build ships `dist/config-manifest.json` and its runtime node supports it, a configuration change whose every setting applies live is published to the running instance, which does not restart and needs no backup acknowledgment; everything else redeploys as before, and a publish the node refuses falls back to a redeployment. The configuration page previews which changes take effect at once, which need a restart and why, and which settings the instance overrides with its own value or an environment variable, and the configuration view shows the running configuration status. New endpoints `POST /api/deployment/instances/{id}/configurePreview` and `GET /api/deployment/instances/{id}/configurationStatus`; deployment records gain `applyMode`, `configPaths` and `degradedFrom`. The Daemon forwards `publishAppConfig` and `getAppConfigStatus` and announces it in `describeHost`, so Main never sends them to an older Daemon. Masking adds the secrets the configuration manifest declares, and variables of bootstrap sections are locked after installation. The deploy CLI plans configuration changes with Main's preview, so a live change no longer asks for a backup acknowledgment or reports a restart. Restore records and backups tell the caller before a restore that settings the instance saved inside itself cannot be confirmed.

### Patch Changes

- 5a68b8e: Report remote machine CPU, memory, disk and load through the existing node readings and health endpoints, retaining the latest sample while a node is disconnected.
- 812c81f: Keep slow remote deployments on the same archive download across retries while other deployments continue, and report stalled or failed downloads in the deployment log.
- Updated dependencies [1a5db97]
- Updated dependencies [5a68b8e]
  - @nocobase/app-daemon-protocol@0.2.0-beta.2

## 0.2.0-beta.1

### Patch Changes

- a36b8c1: Declare App Daemon and its wire protocol package as Enterprise edition packages.
- Updated dependencies [a36b8c1]
  - @nocobase/app-daemon-protocol@0.2.0-beta.1

## 0.2.0-beta.0

### Minor Changes

- 8a82b0f: Connect remote in-process App Daemons to Deployment and distribute their installation archives with Enterprise Main. Managed applications can use a Main proxy or a direct HTTPS entry.
- 8a82b0f: Add Daemon registration and node credentials to Deployment, and ship a standalone Daemon service for managing an in-process App Host.
- 8a82b0f: Add remote nodes from the Runtime nodes page with one command that installs, configures, registers and starts the Daemon. The Daemon uses Main's configured protocol for both downloads and the management connection. The wizard warns when HTTP sends credentials in plaintext, and offers an explicit opt-in for an untrusted certificate when using HTTPS. The node shows management connection, Host readiness and reachability of internal and public addresses separately. The node list shows whether each node is local or remote, and whether a remote node's Daemon is connected and when Main last heard from it, kept across disconnects. Main prefers the internal address and allows direct access when a public address is available. Deployment admission and operation approval remain independent of automatic address checks.

  Node details prioritize diagnostics, keep the instance list in its own tab, and group editable platform settings separately from local configuration and Daemon reports. New Daemons identify their running release to Main.

### Patch Changes

- 8a82b0f: Improve remote node setup by reporting Host startup failures, confirming token revocation before regeneration, and filtering nodes that need attention. Verify approved HTTPS entries on separate ports of the same hostname and show actionable platform sign-in errors.
- Updated dependencies [8a82b0f]
- Updated dependencies [422fc78]
- Updated dependencies [8a82b0f]
- Updated dependencies [8a82b0f]
- Updated dependencies [8a82b0f]
  - @nocobase/app-daemon-protocol@0.2.0-beta.0

## 0.1.0

- Add a standalone service that manages an in-process App Host and registers with Deployment.
