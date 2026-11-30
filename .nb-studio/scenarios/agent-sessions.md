---
function: "Connected agent sessions"
---

```json
[
  {
    "key": "agent-sessions.list",
    "title": "A user finds a session on a connected computer",
    "expected": "The agent session list opens the selected session and shows its conversation.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.start",
    "title": "A user starts a session on a connected computer",
    "expected": "The session appears for the selected agent and displays the submitted prompt.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.rename",
    "title": "A user renames an agent session",
    "expected": "The chosen title appears in the sessions list after refresh.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.prompt",
    "title": "A user sends a follow-up to an agent session",
    "expected": "The follow-up appears in the session transcript and is delivered to the selected agent.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.cancel",
    "title": "A user cancels running session work",
    "expected": "The session reports that the selected work was canceled and stops streaming its response.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.withdraw",
    "title": "A user withdraws a queued session message",
    "expected": "The selected message is no longer queued for delivery to the agent.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.mark-seen",
    "title": "A user reads a session with an unread reply",
    "expected": "The session's unread indicator clears for that user.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.answer",
    "title": "A user answers a question from a session",
    "expected": "The session records the chosen answer and continues with it.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.choose",
    "title": "A user completes a session choice",
    "expected": "The selected option appears in the session's records.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.linked-record",
    "title": "A user decides whether an agent session can work on a linked record",
    "expected": "The recorded decision is reflected in the session's access to the linked record.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.computer-edit",
    "title": "A user changes a connected computer's name",
    "expected": "The connection list shows the saved name.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agent-sessions.computer-remove",
    "title": "A user removes a connected computer",
    "expected": "The removed connection is no longer offered when starting a session.",
    "permission": true,
    "requires": [
      "runner"
    ]
  }
]
```
