---
function: Schedules
---

```json
[
  {
    "key": "schedules.list",
    "title": "An administrator inspects an automated schedule",
    "expected": "The Tasks tab lists each task with its type (business or system maintenance), status, rule, next run and last run, and opening one shows its rule, time zone, backend, what the page may do with it and its next planned runs.",
    "permission": true
  },
  {
    "key": "schedules.history",
    "title": "An administrator reviews a schedule's recent run",
    "expected": "The task details and the Runs tab show each run's planned time, trigger (scheduled, or manual with who ran it), duration and outcome; opening a run shows its timeline, failure reason and returned summary with credentials redacted.",
    "permission": true
  },
  {
    "key": "schedules.read-vs-manage",
    "title": "Schedules open read-only for viewers and switchable for managers",
    "expected": "With page access and Read, a member sees every task read-only. Manage shows a switch only on tasks whose code allows pausing and Run now only on tasks whose code allows manual runs; other tasks stay read-only for everyone. A read-only API key can list schedules without page access and cannot change them.",
    "permission": true
  },
  {
    "key": "schedules.filter-tasks",
    "title": "An administrator finds a schedule by type, state or name",
    "expected": "The Tasks tab filters by task type (All, Business, System maintenance), by status (enabled, paused, needs attention, removed from code) and by a search on name, scope or job; Reset returns to all tasks."
  },
  {
    "key": "schedules.filter-runs",
    "title": "An administrator narrows the runs to one schedule, period and result",
    "expected": "The Runs tab filters by task, status, trigger and time range (Last 30 days by default); Reset returns to all tasks, statuses and triggers over the last 30 days, and Load more continues the list without repeating or skipping runs."
  },
  {
    "key": "schedules.run-now",
    "title": "A manager runs a task now and retries a failed run",
    "expected": "Run now asks for confirmation, then a manual run recorded with the manager's name appears in the task's runs and reaches its outcome. Retry on a failed or interrupted run starts a new manual run. Running a task that is already running and does not allow overlap is refused with a message.",
    "permission": true
  },
  {
    "key": "schedules.retention",
    "title": "A manager changes how long run history is kept",
    "expected": "The Configuration tab shows the jobs backend, its queues and the history settings with where each value comes from. Where the application saves settings at runtime, a manager can change the days kept and the most runs per task, or restore the defaults; a value set by an environment variable or the deployment stays read-only with its source shown.",
    "permission": true
  },
  {
    "key": "schedules.instance-lost",
    "title": "A run whose instance stopped responding is shown as interrupted",
    "expected": "When the instance running a task stops renewing it for a minute, the run shows Interrupted with a note that another instance took over, the next run proceeds normally, and a late result from the stopped instance does not change either run."
  }
]
```
