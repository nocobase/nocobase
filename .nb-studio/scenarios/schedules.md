---
function: Schedules
---

```json
[
  {
    "key": "schedules.upgrade",
    "title": "An administrator restarts the application after upgrading Scheduler from 1.x",
    "expected": "With automatic pruning enabled, the logs list the obsolete rules removed at startup and show no missing-handler errors for them, even when their scheduled time has passed."
  },
  {
    "key": "schedules.upgrade-cleanup-failure",
    "title": "An administrator starts the application when obsolete schedules cannot be removed",
    "expected": "The application starts with a cleanup warning and the administrator can open Schedules."
  },
  {
    "key": "schedules.maintenance",
    "title": "An administrator checks built-in maintenance tasks in the current language",
    "expected": "API key maintenance and submission receipt cleanup have translated titles and descriptions and offer neither Pause nor Run now. Internal runner and indexing polls are absent.",
    "permission": true
  },
  {
    "key": "schedules.list",
    "title": "An administrator inspects an automated schedule",
    "expected": "The Tasks tab lists each task with its type (business or system maintenance), status, rule, next run and last run, and opening one shows its rule, time zone, backend, what the page may do with it and its next planned runs. A source cut short under a task's name reads in full on hover.",
    "permission": true
  },
  {
    "key": "schedules.detail-back",
    "title": "An administrator returns from a task's details to the task list",
    "expected": "The page header's breadcrumb names the open task, and the details show no back link above their title. On a desktop the Schedules level of the breadcrumb, and on a phone the back arrow in the page header, returns to the task list. A task that cannot be loaded says so and offers Back to tasks."
  },
  {
    "key": "schedules.switch-language",
    "title": "An administrator switches the interface language while viewing schedules",
    "expected": "Without a page reload, task names and descriptions in the task list, the open task, the run history and the open run appear in the new language, and the filters and the open task or run stay as they were."
  },
  {
    "key": "schedules.demo-reset",
    "title": "An administrator reviews the daily demo reset",
    "expected": "With Demo Mode enabled, the read-only reset task shows its configured local time and daily run. Idle minute checks do not appear in the run history.",
    "permission": true
  },
  {
    "key": "schedules.agent-cleanup-failure",
    "title": "An administrator investigates failed agent maintenance",
    "expected": "A failed cleanup of skill files, run data or archived conversations appears as failed in the task history.",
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
    "title": "A manager runs a task now",
    "expected": "Run now asks for confirmation, then a manual run recorded with the manager's user ID appears in the task's runs and reaches its outcome; the task's planned runs do not move.",
    "permission": true
  },
  {
    "key": "schedules.retry",
    "title": "A manager retries a failed run",
    "expected": "Retry on a failed or interrupted run starts a new manual run and leaves the failed one as it was; a run that succeeded or is still running offers no Retry, and asking for one anyway is refused with a message.",
    "permission": true
  },
  {
    "key": "schedules.overlap-refused",
    "title": "Running a task that is already running is refused",
    "expected": "While a run of a task that does not allow overlap is in progress, Run now is refused with a message that the task is running, and no second run is recorded.",
    "permission": true
  },
  {
    "key": "schedules.pause-resume",
    "title": "A manager pauses a task and resumes it",
    "expected": "Switching a pausable task off shows it Paused with no next run, and it does not fire until switched on again; switching it on shows its next run. When the jobs backend refuses the change, the switch stays where it was and an error message is shown.",
    "permission": true
  },
  {
    "key": "schedules.retention",
    "title": "A manager changes how long run history is kept",
    "expected": "The Configuration tab shows the history settings with where each value comes from. Where the application saves settings at runtime, a manager can change the days kept and the most runs per task and save them; a value set by an environment variable or the deployment stays read-only with its source shown, and a save that meets a newer change reloads the settings instead of overwriting them.",
    "permission": true
  },
  {
    "key": "schedules.retention-restore",
    "title": "A manager restores the default history settings",
    "expected": "Restore defaults returns the saved history settings to the values the deployment sets and shows that source again.",
    "permission": true
  },
  {
    "key": "schedules.backend-status",
    "title": "An administrator checks the jobs backend",
    "expected": "The Configuration tab shows the jobs backend, its adapter and its queues; a single-instance backend is marked as such, a shared backend that answered is marked reachable, one that failed to answer is marked not reachable, and one this instance had nothing to ask is marked not verified instead of ready."
  },
  {
    "key": "schedules.instance-lost",
    "title": "A run whose instance stopped responding is shown as interrupted",
    "expected": "When the instance running a task stops renewing it for a minute, the run shows Interrupted with a note that another instance took over, the next run proceeds normally, and a late result from the stopped instance does not change either run."
  },
  {
    "key": "schedules.runs-default-range",
    "title": "An administrator opens Runs when nothing ran in the default time range",
    "expected": "The page says there are no runs in this time range and suggests a longer one, and the filters stay in place, without an empty table or pagination."
  },
  {
    "key": "schedules.load-failed",
    "title": "An administrator opens Schedules while tasks or runs cannot be loaded",
    "expected": "The page says the list could not be loaded and offers Retry instead of an empty table or a zero count. After Retry succeeds the list appears."
  },
  {
    "key": "schedules.retention-refresh",
    "title": "A manager keeps the Configuration tab open while another manager changes how long run history is kept",
    "expected": "After Refresh, or after a save that is refused because the settings changed, the fields show the values the other manager saved and Save is unavailable until a field is edited again. An edit to a setting the other manager did not change stays in its field."
  }
]
```
