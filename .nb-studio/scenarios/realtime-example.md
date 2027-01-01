---
function: Realtime examples
---

```json
[
  {
    "key": "realtime-example.task-notification-failure",
    "title": "A user assigns a task when Inbox is unavailable",
    "expected": "The dialog closes, the board shows the task once, and a message confirms creation and explains that the notification failed."
  },
  {
    "key": "realtime-example.task-create",
    "title": "A user creates and assigns a task on the Tasks board",
    "expected": "The new task appears on the Tasks board of the creator and of the assignee without a page refresh, and the assignee receives a notification in Inbox."
  },
  {
    "key": "realtime-example.task-required-marks",
    "title": "A user sees which fields a new task requires",
    "expected": "In New task, Title, Description and Assignee show a red asterisk after the label, and assistive technology announces the title, description and assignee controls as required without reading the asterisk. Creating with an empty title and description shows an error under each field and creates nothing."
  },
  {
    "key": "realtime-example.task-status",
    "title": "A participant moves a task to another status",
    "expected": "The new status shows on the task in every open Tasks board of its creator and assignee without a page refresh, and the other participant receives a notification in Inbox."
  },
  {
    "key": "realtime-example.export",
    "title": "A user exports the tasks they can see",
    "expected": "Exports shows the export progressing to completed, also in a second window, and the downloaded CSV lists only the tasks visible to that user.",
    "permission": true
  },
  {
    "key": "realtime-example.task-discard",
    "title": "A user leaves a new task they have started to fill in",
    "expected": "Escape, Cancel, the close button and the browser's Back ask Discard changes?; Keep editing leaves the input as typed and Discard changes closes the dialog. An untouched form closes without asking, and creating the task closes it without asking."
  }
]
```
