---
function: App Host deployment set recovery
---

```json
[
  {
    "key": "app-host-restore.tenant-schema",
    "title": "An operator restores a PostgreSQL tenant while another tenant uses the same database",
    "expected": "The tenant has its original records again. The second tenant stays online with its latest records.",
    "requires": ["docker"]
  },
  {
    "key": "app-host-restore.wrong-schema",
    "title": "An operator tries to restore another tenant's PostgreSQL backup",
    "expected": "The error identifies the schema mismatch even when the tenants have different encryption keys. Both tenants keep their current records.",
    "requires": ["docker"]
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
