# @nocobase/backup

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
