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
    "key": "schedules.filter-tasks",
    "title": "An administrator finds a schedule by state or name",
    "expected": "The Tasks tab puts the name or key search first, then All, Running and the other states that have schedules as gray segments with their counts. Choosing a state or typing narrows the list and shows Reset, which returns to All with an empty search."
  },
  {
    "key": "schedules.filter-runs",
    "title": "An administrator narrows the runs to one schedule, period and result",
    "expected": "The Runs tab shows a searchable schedule field, a time range select (Last 30 days by default) and the result as gray segments, side by side from the left. Typing in the schedule field narrows its list; any change shows Reset, which returns to All schedules, Last 30 days and All results."
  }
]
```
