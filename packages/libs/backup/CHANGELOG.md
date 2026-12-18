# @nocobase/backup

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
