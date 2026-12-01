---
function: App Host deployment set recovery
---

```json
[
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
    "key": "app-host-restore.legacy",
    "title": "An older control plane submits an invalid deployment set for recovery",
    "expected": "The App Host returns the original whole-set error and leaves the deployments unchanged."
  }
]
```
