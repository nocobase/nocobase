---
function: "Agent work requests"
---

```json
[
  {
    "key": "run-requests.confirm",
    "title": "A requester confirms proposed agent work",
    "expected": "The confirmed request starts an agent run under the allowed execution identity.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "run-requests.reject",
    "title": "A requester rejects proposed agent work",
    "expected": "The rejected request is closed without a new run.",
    "permission": true
  },
  {
    "key": "run-requests.withdraw",
    "title": "A requester withdraws a pending agent request",
    "expected": "The request is marked withdrawn and no longer awaits approval.",
    "permission": true
  },
  {
    "key": "run-requests.run-as-me",
    "title": "A user chooses to start requested work under their own identity",
    "expected": "The resulting run shows the requesting user's execution identity.",
    "permission": true,
    "requires": [
      "runner"
    ]
  }
]
```
