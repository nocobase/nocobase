---
function: Local approval management
---

```json
[
  {
    "key": "approvals.directory-import-failure",
    "title": "An approval manager checks why a deployment did not update an approval",
    "expected": "The flow list shows the approval name (or key on first import), the blocking error, and the version still in use if enabled. The warning disappears after a successful directory, CLI, or ZIP import."
  },
  {
    "key": "approvals.local-import",
    "title": "A developer imports an approval without restarting the application",
    "expected": "Import runs without confirmation. The candidate appears in the version list with any assignment warnings. Submissions remain unchanged and importing the same files again creates no duplicate."
  },
  {
    "key": "approvals.local-batch",
    "title": "A developer imports a batch containing an invalid approval",
    "expected": "The error lists each directory’s outcome, including valid candidates imported after the invalid one and the version to review for each candidate."
  },
  {
    "key": "approvals.local-enable",
    "title": "A developer opens submissions for a new approval",
    "expected": "The preview shows the only initial version, its validation results, data access and latest test. Submissions open on that version only after confirmation."
  },
  {
    "key": "approvals.local-select",
    "title": "A developer chooses which candidate to activate",
    "expected": "Multiple unreviewed versions require a choice. Selecting a number or the latest version opens submissions on that version."
  },
  {
    "key": "approvals.local-disable",
    "title": "A developer closes new submissions",
    "expected": "The plan shows in-flight requests and available references. After confirmation, the approval is disabled and retains its current version."
  },
  {
    "key": "approvals.local-reopen",
    "title": "A developer reopens the reviewed version",
    "expected": "New requests use the previously reviewed version. Repeating the command leaves it selected and shows how to switch to a newer candidate."
  },
  {
    "key": "approvals.local-boundary",
    "title": "A developer checks approvals outside development",
    "expected": "The deployed CLI offers only check. Source commands refuse database changes in production, staging and test."
  }
]
```
