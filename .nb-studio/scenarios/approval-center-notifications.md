---
function: Approval notifications and missing assignees
---

```json
[
  {
    "key": "approvals.open-from-notification",
    "title": "A participant opens an approval from a notification",
    "expected": "The link in a new approval notification opens Approval details at /approvals/<id>, showing the approval's content and history."
  },
  {
    "key": "approvals.notice-inbox",
    "title": "An assignee opens an approval from the inbox",
    "expected": "The in-app message shows its own template without the default email URL and opens the correct approval."
  },
  {
    "key": "approvals.empty-assignee",
    "title": "An applicant submits a request with no eligible reviewer under the fail policy",
    "expected": "The form names the step with no eligible reviewer in the applicant's language, never a translation key or a generic error, and asks them to have an administrator add people to it. The typed values stay and no request is created."
  },
  {
    "key": "approvals.empty-next-step",
    "title": "An approver approves when the next step has no eligible reviewer under the fail policy",
    "expected": "The approval dialog names the next step in the approver's language and asks for an administrator to add people to it; the approver's task stays pending."
  }
]
```
