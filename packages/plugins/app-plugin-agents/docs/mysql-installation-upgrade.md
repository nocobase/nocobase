# MySQL installation and directory index upgrade

`agRuns.directoryKey` retains its full 1100-character capacity. The redundant `(directoryKey, status)` index is removed: directory contention queries use the existing `(runnerId, status)` index and compare the complete directory values afterward. No directory values are shortened or rewritten.

The released creation migration `202610020003_ag_create_runs` is corrected because the old index exceeds MySQL's utf8mb4 index budget and prevents fresh installations from reaching any later migration. `202610260001_ag_drop_directory_index` removes that index from existing installations. When the corrected creation migration has already omitted it, the correction is skipped without a history entry so a fresh installation remains reversible. When executed against an old schema, the forward correction is irreversible because restoring that index would invalidate MySQL installations again.

## Existing installations

Back up the application database and use its normal maintenance procedure. With the corrected package installed, review `pnpm nocobase db repair --dry-run` from the application directory. The checksum change for this correction is `202610020003_ag_create_runs`. Investigate any other checksum differences before acknowledging this one with `pnpm nocobase db repair`. Then apply the forward migration with `pnpm nocobase db apply`. Restore a compatible backup if the old runtime requires the old schema.

## A failed MySQL installation

MySQL DDL can leave tables behind when index creation fails, even without a successful migration history entry. Checksum repair updates history only. Reconcile the partial schema before retrying an installation containing application data. A confirmed disposable installation can start again on a new empty database.
