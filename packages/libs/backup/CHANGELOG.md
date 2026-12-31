# @nocobase/backup

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- c3c9b2a: Fix Oracle comparisons, SQL Server foreign keys, PostgreSQL backup errors, installer checks, shared package scaffolding and authorization plugin peer dependencies.

## 3.0.0-beta.1

### Patch Changes

- 8b26c0e: Use native tar and parallel gzip (`pigz`) when available to speed up backup creation and extraction, and check the supplied SHA-256 digest before extracting a backup. The speedup was measured with GNU tar and `pigz`; with plain `gzip` or the Node fallback, creating and extracting a backup can be slower than before. Reading a backup now keeps a private temporary copy of the archive, so restore and verification need free temporary space for one extra compressed copy.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [29323f4]
- Updated dependencies [1fce6dc]
- Updated dependencies [3c72762]
- Updated dependencies [cf23bfe]
  - @nocobase/tar@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.4

### Patch Changes

- ed9e0cb: Back up and restore only the configured KingbaseES schema, defaulting to public. Install matching sys_dump, sys_restore and ksql clients on the runtime node. The backup capabilities JSON now includes result.kingbase. Rebuild older applications with the updated CLI, server and backup library before deploying, backing up or restoring them on a new Host.

## 0.1.0-beta.3

### Patch Changes

- 2a91b6b: Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

  Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.

## 0.1.0-beta.2

### Patch Changes

- 55ceadd: Limit hosted tenant PostgreSQL backups and restores to the tenant's configured schema and reject restores to a different schema.

## 0.1.0-beta.1

### Patch Changes

- 93313a4: Raise the supported dependency floors for Cross Spawn, MySQL, SQL Server, and the Web Push HTTP client to include upstream security fixes.

## 0.1.0-beta.0

### Minor Changes

- 28a7606: Add built-in backup commands, disk-specific path exclusions, and application compatibility checks for restore.
- 28a7606: Add an application backup library for databases and local uploads. Publish archives only after all selected databases export successfully and the archive passes integrity checks.

## 0.0.1
