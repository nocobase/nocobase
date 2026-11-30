---
function: "Ticket lifecycle example"
---

```json
[
  {
    "key": "lifecycle-tickets.create",
    "title": "A user submits a ticket in the lifecycle example",
    "expected": "A new ticket appears in the ticket list in its initial state.",
    "permission": true
  },
  {
    "key": "lifecycle-tickets.transition",
    "title": "An authorized user moves a ticket to the next allowed state",
    "expected": "The ticket shows the new state and the recorded event.",
    "permission": true
  },
  {
    "key": "lifecycle-tickets.management",
    "title": "An operator updates a ticket's management fields",
    "expected": "The selected ticket shows the saved management change.",
    "permission": true
  }
]
```
