---
function: Agent chat messages not sent
---

```json
[
  {
    "key": "agent-chat-unsent.reload-send-again",
    "title": "A user reloads the page and sends again a message that was refused while the agent was replying",
    "expected": "After the reload, on the conversation page and in the side panel, the message still shows as Not sent with its text and files and is not sent by itself; Send again adds it to the conversation once, and another tab open on the same conversation never shows it as Not sent."
  },
  {
    "key": "agent-chat-unsent.discard",
    "title": "A user discards a message that was not sent",
    "expected": "The message disappears, the message box takes a new message, and the message stays gone after a reload."
  },
  {
    "key": "agent-chat-unsent.other-person",
    "title": "Another person signs in on a browser tab where a message was not sent",
    "expected": "Nothing of the previous person's message shows, and it does not come back when the previous person signs in again.",
    "permission": true
  },
  {
    "key": "agent-chat-unsent.sign-out",
    "title": "A user signs out on a browser tab where a message was not sent and signs in again",
    "expected": "The message does not come back. Opening other pages of the application while still signed in keeps it.",
    "permission": true
  },
  {
    "key": "agent-chat-unsent.files-expired",
    "title": "A user sends again a message whose files are more than a day old",
    "expected": "The message stays Not sent and says that some files are no longer available and have to be added again."
  }
]
```
