---
function: Schedules
---

```json
[
  {
    "key": "schedules.list",
    "title": "An administrator inspects an automated schedule",
    "expected": "Schedules shows the selected schedule's enabled state and next execution time.",
    "permission": true
  },
  {
    "key": "schedules.history",
    "title": "An administrator reviews a schedule's recent run",
    "expected": "The schedule details show the run's timestamp and outcome.",
    "permission": true
  },
  {
    "key": "schedules.read-vs-manage",
    "title": "Schedules open read-only for viewers and switchable for managers",
    "expected": "With page access and Read, a member sees schedules without switches. Manage allows changing the schedule. A read-only API key can list schedules without page access and cannot change them.",
    "permission": true
  },
  {
    "key": "schedules.switch",
    "title": "An administrator pauses a schedule and turns it back on",
    "expected": "A schedule switched off shows as paused with no next run time; switched on again, it shows as enabled with its next run time."
  }
]
```
