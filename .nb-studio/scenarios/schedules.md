---
function: "Schedules"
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
    "expected": "An identity holding Schedules · View sees System settings › Automation › Schedules with a read-only notice and no controls to switch a schedule on or off, and a switch sent directly is refused. Schedules · Manage adds those controls. A member without either does not see Schedules.",
    "permission": true
  }
]
```
