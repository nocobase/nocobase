---
function: "Office task examples"
---

```json
[
  {
    "key": "office-tasks.list",
    "title": "A staff member opens an assigned office task",
    "expected": "The selected task detail shows its current state and allowed actions.",
    "permission": true
  },
  {
    "key": "office-tasks.edit",
    "title": "A worker updates an assigned office task",
    "expected": "The task shows the saved values after reload.",
    "permission": true
  },
  {
    "key": "office-tasks.advance",
    "title": "An authorized worker advances an office task",
    "expected": "The task history shows the resulting state and responsible actor.",
    "permission": true
  },
  {
    "key": "office-tasks.add-row",
    "title": "A worker adds a row to an office task",
    "expected": "The new row appears under the selected task.",
    "permission": true
  }
]
```
