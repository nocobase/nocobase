---
function: "Issues and workflow"
---

```json
[
  {
    "key": "issues.list",
    "title": "A project member finds an issue in the project",
    "expected": "The project issue list shows matching issues and opens the selected issue's details.",
    "permission": true
  },
  {
    "key": "issues.create",
    "title": "A project member creates an issue",
    "expected": "A new issue with the submitted title and opening status appears in the selected project.",
    "permission": true
  },
  {
    "key": "issues.edit",
    "title": "An issue editor changes the issue description",
    "expected": "The issue shows the revised description after reload.",
    "permission": true
  },
  {
    "key": "issues.assign",
    "title": "An issue editor assigns a responsible member",
    "expected": "The issue identifies the selected member as the assignee.",
    "permission": true
  },
  {
    "key": "issues.label",
    "title": "An issue editor applies a label",
    "expected": "The label appears on the issue and the issue is returned by a filter for that label.",
    "permission": true
  },
  {
    "key": "issues.change-status",
    "title": "An issue editor advances an issue through the configured workflow",
    "expected": "The issue appears under the new status and its activity records the transition.",
    "permission": true
  },
  {
    "key": "issues.delete",
    "title": "An issue editor deletes a disposable issue",
    "expected": "The issue disappears from the active list and appears in the deleted issue view where supported.",
    "permission": true
  },
  {
    "key": "issues.restore",
    "title": "An issue editor restores a deleted issue",
    "expected": "The restored issue appears again in the active issue list with the same identifier.",
    "permission": true
  },
  {
    "key": "issues.subtask",
    "title": "An issue editor creates a subtask",
    "expected": "The new issue appears under its intended parent with its own identifier.",
    "permission": true
  },
  {
    "key": "issues.link",
    "title": "An issue editor adds a dependency between issues",
    "expected": "The issue detail shows the related issue and the selected dependency type.",
    "permission": true
  },
  {
    "key": "issues.change-link",
    "title": "An issue editor changes a dependency",
    "expected": "The issue detail shows the revised relationship to the same linked issue.",
    "permission": true
  },
  {
    "key": "issues.unlink",
    "title": "An issue editor removes a dependency",
    "expected": "The relationship disappears and both issues remain independently accessible.",
    "permission": true
  },
  {
    "key": "issues.subscribe",
    "title": "A member follows an issue",
    "expected": "The issue indicates that the current member is subscribed.",
    "permission": true
  },
  {
    "key": "issues.unsubscribe",
    "title": "A member stops following an issue",
    "expected": "The issue indicates that the current member is no longer subscribed.",
    "permission": true
  },
  {
    "key": "issues.attach",
    "title": "An issue editor attaches a file to an issue",
    "expected": "The issue displays the new attachment and its file name.",
    "permission": true
  },
  {
    "key": "issues.remove-attachment",
    "title": "An issue editor removes an attachment",
    "expected": "The attachment disappears from the issue while the issue remains available.",
    "permission": true
  }
]
```
