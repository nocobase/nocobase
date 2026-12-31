---
function: Agent chat panel
---

```json
[
  {
    "key": "agent-chat-panel.reload-keeps-state",
    "title": "A user reloads the page with the chat panel open on a conversation",
    "expected": "After the reload the panel is open again at the same size, on the same view and conversation; after signing out, or when another person signs in on the same browser tab, the panel starts closed and shows nothing of the previous person's conversations.",
    "permission": true
  },
  {
    "key": "agent-chat-panel.list-full-screen",
    "title": "A user opens the full conversation list from the panel's list",
    "expected": "The panel's conversation list header shows New conversation, Open full screen and Close; Open full screen shows My conversations on its own page and closes the panel. In an application without the conversation list page the button is absent."
  },
  {
    "key": "agent-chat-panel.unread-marker",
    "title": "A user spots conversations with new replies in the lists",
    "expected": "On My conversations and in the panel's list, a conversation with an unread reply shows one dot after its title and no separate New reply tag, every title starts at the same left edge, and the current and hovered rows are clearly distinct in the light and dark themes."
  },
  {
    "key": "agent-chat-panel.new-conversation-button",
    "title": "A user starts a new conversation from a conversation header or list",
    "expected": "The New conversation buttons in the side panel's conversation header and list header, on the My conversations page and in its list all show a plus and say New conversation on hover; each opens an empty new conversation. In an application without the My conversations page, a conversation's own page shows the same plus at the top, says New conversation on hover and opens the side panel on an empty new conversation. The Edit message button on a sent message still shows a pen."
  },
  {
    "key": "agent-chat-panel.page-default-conversation",
    "title": "A user opens My conversations from the navigation to carry on with a conversation",
    "expected": "On a desktop-wide window the page opens with a conversation beside the list and its id in the address: the latest one that needs the user, otherwise the latest one, or a new conversation when the user has none; the browser's Back returns to the page the user came from. On a phone the list shows first."
  },
  {
    "key": "agent-chat-panel.history-back",
    "title": "A user on a phone goes back from the conversation list opened in the chat panel",
    "expected": "Back or a swipe to the right returns to the conversation, and only the next one closes the panel."
  },
  {
    "key": "agent-chat-panel.unsent-message-switch",
    "title": "A user moves a conversation between the side panel and full screen before sending a message",
    "expected": "The text and the attached files that were not sent are still in the message box after each switch, each file once, and nothing is sent until the user sends it; after sending, the box stays empty across switches."
  },
  {
    "key": "agent-chat-panel.unsent-message-phone",
    "title": "A user on a phone leaves a conversation before sending a message and opens it again",
    "expected": "After closing the panel with its Close button, Back or a swipe, or after going back to the conversation list, opening the same conversation shows the unsent text and files, and nothing was sent; another conversation or a new one starts with an empty message box."
  },
  {
    "key": "agent-chat-panel.unsent-message-person",
    "title": "Another person signs in after someone left a message unsent",
    "expected": "The message box is empty: nothing the previous person wrote or attached shows.",
    "permission": true
  }
]
```
