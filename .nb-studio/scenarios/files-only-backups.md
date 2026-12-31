---
function: Files-only application backups
---

```json
[
  {
    "key": "files-only-backups.create",
    "title": "An operator backs up an application's files while its external database is unavailable",
    "expected": "The verified archive lists local files and remote disk references with no database dumps."
  },
  {
    "key": "files-only-backups.restore",
    "title": "An operator recovers local uploads from a files-only backup",
    "expected": "The restored uploads match the backup and the current database and remote objects remain unchanged."
  },
  {
    "key": "files-only-backups.recover-from-full",
    "title": "An operator recovers local files from a compatible full archive with the CLI",
    "expected": "The restored files match the archive and records added since the backup remain in the database."
  },
  {
    "key": "files-only-backups.host-from-full",
    "title": "A control plane restores only the files of a complete backup through the App Host",
    "expected": "The Host verifies the whole archive against the App's databases first, the restored local files match the backup, each database is reported as skipped and records added since the backup remain in the database."
  },
  {
    "key": "files-only-backups.full-restore",
    "title": "A control plane requests a full restore using a files-only backup",
    "expected": "The Host reports BACKUP_INCOMPLETE and the running application stays available with its current data."
  },
  {
    "key": "files-only-backups.retry",
    "title": "A control plane retries an operation with a different backup mode",
    "expected": "The Host reports OPERATION_CONFLICT and retains the original operation's result."
  }
]
```
