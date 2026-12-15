---
function: Agent conversation options
---

```json
[
  {
    "key": "agent-chat-options.chat-thinking",
    "title": "A user sets the thinking level of a chat with a Chat Agent",
    "expected": "The composer shows the Chat Agent's default level for a new chat; the level chosen there is the new conversation's, a level changed in an existing chat stays after the page reloads, and switching to another Chat Agent shows that agent's own default."
  },
  {
    "key": "agent-chat-options.coding-effort",
    "title": "A user sets the reasoning effort of a Coding Agent conversation",
    "expected": "Only the levels the agent's runtimes report are offered, starting from the user's preferred effort or the agent's default; the chosen level is the conversation's after the page reloads, and an agent without reported levels shows no effort choice.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.new-runtime",
    "title": "A user starts a Coding Agent conversation on a runtime they choose",
    "expected": "With two or more online runtimes the composer offers Auto and each runtime marked Team or Personal; the conversation started on a chosen runtime shows that runtime, and one started on Auto runs where the user's preference sends it.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.switch-runtime",
    "title": "A user switches an idle Coding Agent conversation to another runtime",
    "expected": "Choosing another online runtime asks for confirmation and then shows a notice that the next message switches, which Undo removes; after the next message the conversation shows the new runtime, and the choice is unavailable while the agent works or the conversation is archived.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.narrow-composer",
    "title": "A user adjusts conversation options in the side panel or on a phone",
    "expected": "The composer keeps the attachment button, the agent and one Conversation options button; its popover holds web search, the reasoning effort and the runtimes the agent offers, and the button is marked when a choice differs from the default, in amber while a runtime switch waits for the next message."
  }
]
```
