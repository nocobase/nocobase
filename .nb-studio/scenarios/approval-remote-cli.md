---
function: Remote approval commands
---

```json
[
  {
    "key": "approvals.remote.deletion",
    "title": "An administrator decides what to do after a refused deletion",
    "expected": "Only a whole approval with documents gets a suggestion to stop submissions. A referenced version must be kept, and an unreferenced current version requires selecting another version first."
  },
  {
    "key": "approvals.remote.roles",
    "title": "A flow viewer looks up role keys for assignments",
    "expected": "The CLI lists role keys and titles only for callers with permission to view flows.",
    "permission": true
  },
  {
    "key": "approvals.remote.functions",
    "title": "A flow viewer checks the available approval functions",
    "expected": "The CLI lists registered functions and their read-only status for flow viewers and denies callers without view permission.",
    "permission": true
  },
  {
    "key": "approvals.remote.tasks",
    "title": "A person finds their own pending approval tasks",
    "expected": "A personal session or personal API key shows the caller’s pending tasks. Agent runs and scoped keys cannot list them.",
    "permission": true
  },
  {
    "key": "approvals.remote.files",
    "title": "A reviewer reads selected files from a version",
    "expected": "The sorted path list stays complete when the reviewer requests no contents or only specific files. An unknown path produces an invalid argument error."
  },
  {
    "key": "approvals.remote.assign",
    "title": "A configurator saves assignments without downloading source files",
    "expected": "The result includes the updated revision, assignments, file list and diagnostics with an empty files object."
  },
  {
    "key": "approvals.remote.recovery",
    "title": "A configurator reconciles a stale approval revision",
    "expected": "The rejected write includes a suggestion to read the latest revision, and the saved assignments remain unchanged."
  }
]
```
