---
function: Schedules
---

# Schedules

```json
[
  {
    "key": "schedules.read-vs-manage",
    "title": "Schedules open read-only for viewers and switchable for managers",
    "expected": "An identity holding Schedules · View sees System settings › Automation › Schedules with a read-only notice and no controls to switch a schedule on or off, and a switch sent directly is refused. Schedules · Manage adds those controls. A member without either does not see Schedules.",
    "permission": true
  }
]
```
