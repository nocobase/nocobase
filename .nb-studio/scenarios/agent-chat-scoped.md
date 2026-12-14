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
  }
]
```
