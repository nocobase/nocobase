---
function: "Mail drafts and sending"
---

```json
[
  {
    "key": "mail-compose.save-draft",
    "title": "A user saves a mail draft",
    "expected": "The Drafts folder reopens the message with the saved recipients, subject, and body.",
    "permission": true
  },
  {
    "key": "mail-compose.draft-conflict",
    "title": "A user resolves conflicting versions of a draft",
    "expected": "The reopened draft displays the chosen version.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-compose.attach",
    "title": "A user attaches a file to a draft",
    "expected": "The draft shows the uploaded test attachment and its file name.",
    "permission": true
  },
  {
    "key": "mail-compose.send",
    "title": "A user sends a message from a permitted account",
    "expected": "The intended test inbox receives one message with the submitted subject and body.",
    "permission": true,
    "requires": [
      "mail"
    ]
  },
  {
    "key": "mail-compose.send-bulk",
    "title": "A user sends messages to multiple test recipients",
    "expected": "Each intended recipient receives their own message from the selected account.",
    "permission": true,
    "requires": [
      "mail"
    ]
  }
]
```
