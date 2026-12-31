# NocoBase App Daemon

App Daemon owns one managed in-process App Host. Use Node.js 24 or newer on Linux or macOS. Set `NOCOBASE_DAEMON_HOME` to select a state directory. It defaults to `~/.nocobase-daemon`.

Keep `tar` and `gzip` on the service's PATH. Install `pigz` for parallel compression on each node that runs deployments and backups (`apt-get install --no-install-recommends pigz` on Debian or Ubuntu, or `brew install pigz` on macOS). Check with `tar --version` and `pigz --version` as the service user. Without `pigz`, native tar uses gzip automatically. Installation and startup do not require pigz. Backup and restore run the deployed application's own CLI, so rebuild older releases with the updated backup package to benefit.

In Main, open **Add remote node**, choose the node settings, and copy the installation command. Run that one command on the target machine. The installer downloads and verifies the archive against its SHA-256 digest, writes the Daemon configuration, uses the one-time token to register, and starts the Daemon in the background. The token is not written to the configuration file.

New remote nodes receive a 12-character Nano ID. Use the Daemon supplied by Main to register a new node. Existing UUID nodes keep their ID and can reconnect or re-enroll with their protocol 2 Daemon.

Main can use an HTTP or HTTPS domain or IP, including the port and application base path. HTTP uses unencrypted HTTP for downloads and registration and WS for the management connection. Registration tokens and node credentials travel in plaintext, so use HTTP only on a trusted network. Daemon logs a warning at startup. HTTPS uses HTTPS and WSS without falling back to HTTP on certificate errors.

For local development with an untrusted certificate, open the wizard at Main’s HTTPS URL, for example `https://127.0.0.1:15469/main/settings/deployment/nodes`, and enable **Allow an untrusted Main certificate**. The generated command applies the setting to both installer downloads and writes `server.tls.allowUntrusted: true` for later HTTPS and WSS connections to this Main. Keep the default `false` for production. A loopback Main URL works only when the Daemon runs on the same machine.

The installation command takes `--name`, `--listen`, `--port`, `--internal-address` and `--public-address` as needed. With no overrides on a new installation, the local hostname is the node name, the listener binds to `127.0.0.1`, the operating system assigns a free port, and both node addresses are unset. You can also run `nocobase-daemon init` and edit the file for manual setup. Use `status --json` for local process and Host status, `logs` for background logs, and `stop` to shut down the Host. Use `start --foreground` under a process supervisor.

Example `config.yml`:

```yaml
schemaVersion: 1
server:
  url: https://main.example.com/main
  apiPrefix: /api/deployment
  tls:
    allowUntrusted: false
node:
  name: node-01
  appHost:
    type: in-process
    listen: 0.0.0.0
    port: 13001
    directory: hosts/default
  addresses:
    internal: http://private.example.test:13001
    public: https://apps.example.com
```

Configure the App Host’s local listener separately from the node addresses. Set `node.addresses.internal` to an HTTP or HTTPS origin reachable from Main and/or `node.addresses.public` to the HTTP or HTTPS origin users reach. Use a fixed Host port or a stable reverse proxy that forwards `/__live`, application paths and WebSocket upgrades. The Daemon certificate option never changes how Main verifies the node’s public address.

Existing v1 files using `main.url`, `node.type`, `node.host` and `node.access` are still read. When switching to the new layout, keep the same Main URL and Daemon home to reuse the existing node identity. `node.name` is the display name and is not the node ID.

Run `nocobase-daemon update --check` to query Main for a newer release. Run `nocobase-daemon update` to verify and switch to it while retaining the previous release. A running Daemon drains its work and restarts in the background. The in-process applications restart with it.

In Main, authorized Deployment callers can change this node's capacity policy through `PUT /api/deployment/nodes/{id}/capacityPolicy`. Use `{"evictIdleOnCapacity": false}` to keep idle applications running when the Host refuses a start for lack of capacity. The policy is stored in the App Host's control directory and survives Daemon restarts.

## Instance backups

Main negotiates `backup` on each connection. The Daemon checks the database clients available on its PATH at connection time and reports cached versions with Host status. PostgreSQL requires `pg_dump`, `pg_restore` and `psql`. MySQL uses `mysqldump` and `mysql`. MariaDB uses `mariadb-dump` and `mariadb`. SQLite uses the built-in backup support. Reconnect after installing a missing tool.

Keep the Host volumes and operation journal private. Main controls local archive retention and optional private platform copies through `deployment.backups`. Transfers use the configured Main origin, a node credential and a short-lived archive grant. The Daemon verifies the archive before restoring the Host record.

## Instance storage reporting

When Main acknowledges storage reporting during the WebSocket handshake, the Daemon scans `volumes/<instanceId>/storage` under its configured Host directory on connection and every five minutes. It counts the logical size in bytes of regular files, including local database files, uploads and logs for stopped and running instances. It skips symbolic links and excludes files outside that directory. Only instance IDs, byte counts and a UTC sample time are sent. Unreadable directories are omitted. Scans run independently of heartbeats and machine readings. A scan in progress skips the next tick and stops on disconnect.

## Machine resource reporting

After connecting to a Main that supports resource reporting, Daemon sends a sample and refreshes it every minute over the existing management WebSocket. `sampledAt` is the Daemon's UTC collection time. `cpuPercent` is the percentage of busy CPU time across the machine's CPUs over a one-second sample. `memory.totalBytes` is physical memory capped at the cgroup limit. `memory.availableBytes` is sampled by App Host. On Linux it includes reclaimable inactive file cache under a cgroup v1 or v2 limit, excluding active cache and shared memory. The result is capped at the limit and system `MemAvailable` (free memory when unavailable). Missing limits or statistics retain the native Node estimate bounded by system availability. `loadAverage.one`, `five` and `fifteen` are machine-wide load averages.

`disk` measures the filesystem containing `node.appHost.directory`. Its `totalBytes` and `usedBytes` correspond to the size and allocated blocks in `df -B1`. `availableBytes` excludes reserved blocks, so it can be less than total minus used. When a metric is unavailable, its field is `null` and the other metrics are still reported.

## Automatic Host recycling

The switch in **Runtime nodes → Configuration** is off by default. Enabling it authorizes Main to request a restart under sustained memory pressure. It can briefly interrupt every app on this node, including apps reached directly. It does not change eviction or capacity retry policy. Three samples at least ten seconds apart must show both a memory refusal and an inactive in-process revision. The Daemon rechecks pressure and refuses to rotate while a write or an unconfirmed deployment result is outstanding.

Use one Daemon home and one private persistent Host directory per node. Keep the control directory, volumes, cache, identity and `host-recovery.json` together across restarts. Before switching from a Daemon that predates volume locking, stop it and confirm its Host has exited. Never run a legacy Daemon against a live node's storage.

The child holds an exclusive volume lock until it exits. After a Daemon crash the next child waits up to 30 seconds for that lock before starting the Host. A hostname change or a reused PID in `control/owner.json` does not prevent startup. The operation log can still take up to 45 seconds to reopen if another process has the recorded PID. If the lock remains busy, startup fails with `HOST_START_FAILED`. Check that the original Host has exited and the filesystem supports exclusive locks before restarting the Daemon. Do not delete the lock, owner record or receipt.

### Compatibility and rollout

| Main    | Daemon  | Managed Host                    | Behavior                                                              |
| ------- | ------- | ------------------------------- | --------------------------------------------------------------------- |
| Earlier | Either  | Either supported by that Daemon | Existing operations only. Disable recycling before rollback.          |
| Updated | Earlier | Either                          | Main does not send any recovery extension methods.                    |
| Updated | Updated | Earlier                         | No scoped generation and revision counter. The switch is unavailable. |
| Updated | Updated | Updated                         | Enable per node and check for confirmation from the Daemon.           |

Install the paired Deployment and App Host release and run Main's migrations. Update the Daemon from that Main, including its bundled Host and protocol library, then enable the policy.

**Before rollback**, keep the compatible versions connected until outstanding operations and recovery results have been reconciled. In **Runtime nodes → Configuration**, turn off **Automatic Host recycling** on every enabled remote node. Wait for **Off** on each connected node (`rotationSync: disabled` on node health). A saved switch change while offline is insufficient. Only then roll back Main, the Daemon or the Host.

**After an accidental rollback**, tenants may initially keep serving. If the Daemon restarts with recycling enabled, it rejects the earlier Main's recovery set with `HOST_RECOVERY_STALE` and tenants can return 404. Restore the compatible Main and Daemon with the same identity and storage. Let Main reconnect, reconcile receipts and restore current intent. Verify instance states and tenant access, then follow the disable-and-confirm steps above before retrying rollback.

The existing management protocol negotiates the extension with `x-nocobase-daemon-recycle: 1` on the authenticated WebSocket upgrade. Main also checks the Host generation and recovery journal on scoped status. The status probe and `getRecycleState` never start the Host. The following commands are private to the management connection.

- `setRecyclePolicy` stores a node and generation checked revision. Reusing a revision with different contents is rejected.
- `recycleHost` binds the operation to a node, original generation, policy revision and increasing sequence. Once accepted on disk the Daemon may complete that drain and replacement during a management outage. It never initiates another rotation while offline.
- `recoverHost` needs a fresh authorization for the replacement generation. The Daemon stores a digest and per-instance revision and result codes. It does not persist the request's configuration or environment in the journal. A replay cannot apply different contents.
- `confirmRecovery` removes a matching receipt after Main commits the outcome. The sequence and rate history survive confirmation. If the Daemon exits during recovery, Main must reconcile the interrupted receipt and authorize current intent for the new process.

Management loss alone leaves a working Host serving tenants. A completed replacement can remain empty until Main reconnects. Main allows up to five minutes for idle connections and 30 seconds for draining. A blocked shutdown may take additional time. Expect HTTP 503 with `Retry-After` at the Main proxy. Reconnect streams after recovery and check operation state before resubmitting a write.

## Automatic updates

After installing a release with automatic updates, the Daemon checks Main once on each connection. By default it updates from 02:00 in the node's time zone, with a stable delay of 0–59 minutes per node. Set the following optional section in `~/.nocobase-daemon/config.yml`, then run `nocobase-daemon stop && nocobase-daemon start`. Check the schedule with `nocobase-daemon status`.

```yaml
update:
  auto: cron
  cron: '0 2 * * *'
  timeZone: Asia/Shanghai
```

Use a five-field Cron expression. Omit `timeZone` to use the system zone. Set `auto: off` to opt out or `auto: immediate` to update within ten minutes of discovering a new release. Busy nodes and nodes awaiting result acknowledgments check again locally every five minutes. Cron attempts expire two hours after the scheduled time. Updates restart the Daemon and its applications. If the new Host fails to start, the Daemon restores the previous version and skips that release until a newer release or a manual update. To enable this feature on older nodes, run `nocobase-daemon update` once.

## Controller paths and lifecycle

For a controller mounted at `/main` with release APIs at `/main/api/releases`, pass `--server https://main.example.com/main --api-prefix /api/releases` to `nocobase-daemon setup` along with `--token-stdin`. The prefix is saved as `server.apiPrefix`. Use a slash-prefixed path without a trailing slash. Registration, WebSocket connections, artifacts, backups and updates use this prefix. Omitting it retains the existing setting or defaults to `/api/deployment`.

Check `describeHost` for each lifecycle method before sending it. `startDeployment` takes the deployment specification used for `applyDeployment`. `stopDeployment` and `restartApp` take the owning scope and App ID. A restart may include a reason. All three run through App Host management.

Tests require OpenSSL to generate a temporary self-signed certificate.
