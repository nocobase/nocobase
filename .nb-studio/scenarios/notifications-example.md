---
function: "Task notification example"
---

```json
[
  {
    "key": "notifications-example.create",
    "title": "A user creates a task with a recipient in the notification example",
    "expected": "The sample task opens with the saved title and recipient.",
    "permission": true
  },
  {
    "key": "notifications-example.edit",
    "title": "A user updates the sample task",
    "expected": "The task detail shows the saved changes.",
    "permission": true
  },
  {
    "key": "notifications-example.receive",
    "title": "An intended recipient receives a sample task update",
    "expected": "The recipient's inbox shows the notification associated with the same task.",
    "permission": true
  }
]
```
