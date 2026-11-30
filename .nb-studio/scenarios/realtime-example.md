---
function: "Realtime example"
---

```json
[
  {
    "key": "realtime-example.create-task",
    "title": "A user creates a task in the realtime example",
    "expected": "The task list opens the newly saved task from its detail link.",
    "permission": true
  },
  {
    "key": "realtime-example.task-update",
    "title": "A user opens a task while another session changes it",
    "expected": "The open task view reflects the changed task without a full page reload.",
    "permission": true
  },
  {
    "key": "realtime-example.task-inbox",
    "title": "A user opens a task from their realtime inbox",
    "expected": "The inbox entry opens the detail for the corresponding task.",
    "permission": true
  },
  {
    "key": "realtime-example.export",
    "title": "A user requests a background export",
    "expected": "The export view shows completion and makes the generated file available.",
    "permission": true
  },
  {
    "key": "realtime-example.personal-event",
    "title": "A user sends a personal update in the Realtime Lab",
    "expected": "The intended identity sees the test event in its live feed.",
    "permission": true
  },
  {
    "key": "realtime-example.counter",
    "title": "A user increments the shared example counter",
    "expected": "Connected subscribers see the updated count."
  },
  {
    "key": "realtime-example.room-access",
    "title": "A user changes access to an example room",
    "expected": "Only sessions with the resulting access receive the room's event.",
    "permission": true
  },
  {
    "key": "realtime-example.room-event",
    "title": "A user sends an authorized room update",
    "expected": "The update appears in the selected room's event feed.",
    "permission": true
  },
  {
    "key": "realtime-example.reconnect",
    "title": "A user reconnects after an interrupted realtime session",
    "expected": "The connection becomes active and subsequent updates appear in the feed."
  }
]
```
