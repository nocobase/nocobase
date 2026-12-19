---
function: Conversation links
---

```json
[
  {
    "key": "agent-chat.link",
    "title": "A user adds a business record to a conversation",
    "expected": "The conversation lists the linked record under its title.",
    "permission": true
  },
  {
    "key": "agent-chat.unlink",
    "title": "A user removes a business link from a conversation",
    "expected": "The selected link disappears without deleting the original record.",
    "permission": true
  },
  {
    "key": "agent-chat.context-link",
    "title": "A member asks about records on the current page",
    "expected": "Conversation details show each readable record enabled for automatic linking once. Unreadable and disabled records stay out of the list.",
    "permission": true
  },
  {
    "key": "agent-chat.runner-context-link",
    "title": "A member starts a Runner conversation about a record",
    "expected": "The Runner conversation lists only readable records enabled for automatic linking from the first message.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.context-link-failure",
    "title": "A member asks a question while record lookup is unavailable",
    "expected": "The conversation accepts the message even when a linked record cannot be resolved."
  },
  {
    "key": "agent-chat.link-heading",
    "title": "A member identifies related records by group",
    "expected": "Conversation details show the localized group title or the custom label and icon configured for that page."
  },
  {
    "key": "agent-chat.link-open",
    "title": "A member opens a linked record from conversation details",
    "expected": "The record opens in the configured view or on its application page without reloading the app. External links and modified clicks follow the browser’s usual behavior."
  }
]
```
