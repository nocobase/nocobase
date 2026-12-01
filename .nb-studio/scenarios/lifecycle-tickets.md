---
function: Ticket lifecycle example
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
  },
  {
    "key": "lifecycle-tickets.queue-phone",
    "title": "An agent opens the ticket queue on a phone for the first time",
    "expected": "At 375×667 with no saved guide preference and without scrolling, the About this example guide is folded to its title and the top edge of the Ticket queue card is at most 300px from the top of the screen; signed in as a customer, the page description shows the full reopen window, including its unit.",
    "permission": true
  }
]
```
