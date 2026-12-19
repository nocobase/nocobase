---
function: App Host deployment set recovery
---

```json
[
  {
    "key": "app-host-restore.tenant-schema",
    "title": "An operator restores a PostgreSQL or KingbaseES tenant while another tenant uses the same database",
    "expected": "The tenant has its original records again. The second tenant stays online with its latest records.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.wrong-schema",
    "title": "An operator tries to restore another tenant's PostgreSQL or KingbaseES backup",
    "expected": "The error identifies the schema mismatch even when the tenants have different encryption keys. Both tenants keep their current records.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.capabilities",
    "title": "An operator checks whether a release can back up and restore a PostgreSQL or KingbaseES schema",
    "expected": "The release CLI reports schema backup and restore support separately for its installed backup library without opening the database."
  },
  {
    "key": "app-host-restore.unsupported-deployment",
    "title": "An operator deploys an older application to PostgreSQL or KingbaseES",
    "expected": "The deployment asks the operator to rebuild with schema backup and restore support. The older release never starts and any previous release keeps serving with its original configuration."
  },
  {
    "key": "app-host-restore.dormant-start",
    "title": "An operator starts a dormant application with a PostgreSQL configuration its release cannot support",
    "expected": "The start reports the missing schema backup or restore capability. The application stays dormant with its original deployment and configuration, even when the two configurations share a revision."
  },
  {
    "key": "app-host-restore.dormant-docker-start",
    "title": "An operator starts a dormant Docker application that cannot confirm PostgreSQL schema isolation",
    "expected": "The operator sees a request to rebuild the release. The application stays dormant with its original configuration and no application container starts.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.image-unavailable",
    "title": "An operator deploys a PostgreSQL application with an unavailable Docker image",
    "expected": "The deployment reports the missing platform image or the registry pull error, and the current release keeps serving.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.concurrent-backup",
    "title": "An operator deploys an incompatible Docker release during an online PostgreSQL backup",
    "expected": "The deployment reports missing schema support. The backup continues on the current release and its archive remains available.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.unsupported-backup",
    "title": "An operator backs up a PostgreSQL or KingbaseES application whose release cannot confirm schema isolation",
    "expected": "The backup reports the missing capability. The application stays online and existing archives remain available."
  },
  {
    "key": "app-host-restore.unsupported-restore",
    "title": "An operator restores a PostgreSQL or KingbaseES backup made with an older release",
    "expected": "The restore reports that the backup release needs schema backup and restore support. The current application stays online with its latest data."
  },
  {
    "key": "app-host-restore.partial",
    "title": "A control plane recovers valid deployments from a mixed deployment set",
    "expected": "Valid deployments recover and the App Host response identifies each rejected deployment by position and error code."
  },
  {
    "key": "app-host-restore.preserve-rejected",
    "title": "A control plane preserves existing applications with rejected recovery entries",
    "expected": "Each existing application referenced by a rejected entry keeps its prior runtime state and scope."
  },
  {
    "key": "app-host-restore.replace-deployment-id",
    "title": "A control plane recovers an existing application under a new deployment ID",
    "expected": "The whole-Host recovery status shows the application running under the new deployment ID, with the old deployment removed."
  },
  {
    "key": "app-host-restore.legacy",
    "title": "An older control plane submits an invalid deployment set for recovery",
    "expected": "The App Host returns the original whole-set error and leaves the deployments unchanged."
  },
  {
    "key": "app-host-restore.keep-published-config",
    "title": "An operator restarts the App Host and an application with published configuration fails to recover",
    "expected": "The deployment is reported as failed, and once the fault is fixed the next recovery runs the application with the configuration published last, with its earlier versions still kept as backups."
  }
]
```
