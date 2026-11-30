---
function: "Mailbox and message management"
---

```json
[
  {
    "key": "mail-inbox.open",
    "title": "A user opens a message from their mailbox",
    "expected": "The opened message shows the subject and body of the selected message.",
    "permission": true
  },
  {
    "key": "mail-inbox.team",
    "title": "A team member opens an authorized shared mailbox",
    "expected": "The team member can read the intended shared message under the assigned access.",
    "permission": true
  },
  {
    "key": "mail-inbox.search",
    "title": "A user searches mail by subject",
    "expected": "The mailbox shows messages that match the supplied subject search.",
    "permission": true
  },
  {
    "key": "mail-inbox.update",
    "title": "A user changes a message's read or flagged state",
    "expected": "The selected message shows the updated state after refresh.",
    "permission": true
  },
  {
    "key": "mail-inbox.label",
    "title": "A user applies a label to a message",
    "expected": "The message appears in the chosen label's filtered list.",
    "permission": true
  },
  {
    "key": "mail-inbox.move",
    "title": "A user moves a message to another folder",
    "expected": "The message appears under the destination folder on the connected account.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-inbox.delete",
    "title": "A user deletes a disposable message",
    "expected": "The message leaves the original folder according to the mailbox's delete behavior.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-inbox.retry-content",
    "title": "A user retries loading a stored message body",
    "expected": "The requested message shows its body once retrieval succeeds.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-inbox.bulk-update",
    "title": "A mail manager updates the selected messages together",
    "expected": "Only the selected messages show the requested management change.",
    "permission": true
  },
  {
    "key": "mail.team-view-vs-process",
    "title": "Team mail lets supervisors read members' mail and only processors change it",
    "expected": "An identity holding Team mail · View opens Team mail and reads every member's synchronized messages; opening a message does not mark it read and offers no reply, and no batch actions are offered. Holding Team mail · Process as well adds mark read, star, archive and move for members' messages. A member without Team mail · View does not see Team mail.",
    "permission": true,
    "requires": [
      "mail"
    ]
  }
]
```
