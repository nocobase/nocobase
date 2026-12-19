---
function: Agent conversations opened from a business page
---

```json
[
  {
    "key": "agent-chat-scoped.empty-state",
    "title": "A user opens the agent from a business page that has its own guidance",
    "expected": "The side panel shows the business's explanation of what the agent can and cannot do and its example prompts in place of the general introduction, also when the page hands over only its context; choosing an example puts its text in the message box without sending it."
  },
  {
    "key": "agent-chat-scoped.reuse-empty",
    "title": "A user opens the agent from several places on a business page without sending a message",
    "expected": "The conversation history gains at most one new conversation, and the side panel keeps showing it with the context and draft of the last place the user opened it from."
  },
  {
    "key": "agent-chat-scoped.keep-active",
    "title": "A user opens the agent again on a record whose conversation is in progress",
    "expected": "The side panel keeps that conversation with its messages and the page's updated context; opening the agent on a different record or in another business starts a separate new conversation."
  },
  {
    "key": "agent-chat-scoped.context-chips",
    "title": "A user reads the context a business page hands to the agent before sending",
    "expected": "In the message box, a single context chip with a long name, such as an approval's title, fills the whole row before it ends in an ellipsis; next to a short chip such as \"2 problems in V3\", the long chip uses the rest of the row or moves to a row of its own, and short chips stay side by side, also in a narrow side panel."
  },
  {
    "key": "agent-chat-scoped.sent-context",
    "title": "A user checks which context went with a sent message",
    "expected": "Below the sent message, each context tag stays within the message column: a long tag shows its beginning and ends in an ellipsis instead of being cut off at the left, and clicking it shows the full context."
  }
]
```
