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
    "expected": "With two or more online runtimes the composer offers Auto and each runtime marked Team or Personal, listing the user's own personal runtimes and the team runtimes they may use but never another user's personal runtime; the conversation started on a chosen runtime shows that runtime, and one started on Auto runs where the user's preference sends it.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.runtime-offline",
    "title": "A user sends a message after the runtime they chose went offline",
    "expected": "The composer says the chosen runtime is no longer available and holds the message until the user chooses another runtime, uses Auto or undoes the switch; the message never runs on a runtime the user did not choose.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.undo-switch",
    "title": "A user undoes a pending runtime switch",
    "expected": "After Undo the pending notice disappears and the next message runs on the conversation's original runtime.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat-options.narrow-composer",
    "title": "A user adjusts conversation options in the side panel or on a phone",
    "expected": "The composer keeps the attachment button, the agent and one Conversation options button; its popover holds web search and the reasoning effort the agent offers, and the button is marked when a choice differs from the default."
  },
  {
    "key": "agent-chat-options.narrow-runtime",
    "title": "A user switches a conversation's runtime from a phone",
    "expected": "The Conversation options popover lists the online runtimes, scrolling when they are many; after confirming another one the options button shows an amber dot and the notice above the composer names the runtime the next message switches to.",
    "requires": ["runner"]
  }
]
```
