---
function: Mail drafts and sending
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
    "requires": ["mail"]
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
    "expected": "With Send permission the test recipient receives one message. A member with only Use can save a draft but cannot send it.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.send-bulk",
    "title": "A user sends messages to multiple test recipients",
    "expected": "Each test recipient receives one separate message when the sender has Send permission. Without it, bulk delivery is unavailable.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.signature-template-images",
    "title": "A user sends a message whose signature and template contain images",
    "expected": "The test recipient's mail app, such as Gmail on the web, shows the signature and template images in the message body.",
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.retry-own-send",
    "title": "A user retries their own failed send",
    "expected": "A failed send of the user's own message shows as pending again after retrying, then as sent once delivery succeeds.",
    "permission": true,
    "requires": ["mail"]
  },
  {
    "key": "mail-compose.cancel-own-send",
    "title": "A user cancels a pending send of their own",
    "expected": "A pending send the user cancels shows as cancelled and the message is not delivered.",
    "requires": ["mail"]
  }
]
```
