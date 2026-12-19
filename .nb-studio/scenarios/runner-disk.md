---
function: Runner disk reserves
---

```json
[
  {
    "key": "runner-disk.pressure",
    "title": "Protect free space when an application raises its disk reserve",
    "expected": "The runner reclaims eligible workspaces and reports low disk space if the remaining free space is still below the requested reserve.",
    "requires": ["runner"]
  },
  {
    "key": "runner-disk.resume",
    "title": "Resume queued work by lowering or disabling the disk reserve",
    "expected": "A waiting task starts as soon as the new reserve permits it, without a runner restart.",
    "requires": ["runner"]
  },
  {
    "key": "runner-disk.shared",
    "title": "Keep default protection on a shared runner",
    "expected": "With no local override, a runner shared by an application that disables protection and one that sends no setting still reports a 5 GiB reserve.",
    "requires": ["runner"]
  }
]
```
