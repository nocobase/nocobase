---
function: Agent conversations
---

```json
[
  {
    "key": "agent-chat.role-directory",
    "title": "A member chooses an agent from the chat directory",
    "expected": "Only enabled agents and models available to the member appear. Restricted agents, management settings, credentials and runner configuration stay private.",
    "permission": true
  },
  {
    "key": "agent-chat.create",
    "title": "A user starts an agent conversation",
    "expected": "A new conversation owned by the user appears in the conversation list.",
    "permission": true
  },
  {
    "key": "agent-chat.pick-chat-agent",
    "title": "A user starts a chat with a Chat Agent they choose",
    "expected": "The chat panel lists by name only the enabled Chat Agents the user may chat with, the reply in the new conversation comes from the chosen agent's provider and model, and the conversation's agent tag, the reply's author and the conversation details all show the agent's name.",
    "permission": true
  },
  {
    "key": "agent-chat.chat-agent-gone",
    "title": "A user reopens a conversation whose Chat Agent was disabled",
    "expected": "The conversation opens with its transcript, still named after its Chat Agent and marked unavailable, with a notice that its agent is no longer available; the panel does not send a new message in it, and its agent picker cannot be changed to another agent."
  },
  {
    "key": "agent-chat.chat-agent-renamed",
    "title": "A user reopens a conversation after its Chat Agent was renamed",
    "expected": "The conversation's agent tag, its replies' author and the conversation details show the Chat Agent's new name."
  },
  {
    "key": "agent-chat.legacy-chat-name",
    "title": "A user opens a conversation that has no Chat Agent",
    "expected": "A conversation started before its model had a Chat Agent shows its model service and model, such as Acme AI · deep, where the agent's name would be."
  },
  {
    "key": "agent-chat.pick-any-agent",
    "title": "A user starts a conversation with any Chat Agent or Coding Agent from one list",
    "expected": "With both kinds configured, the side panel, its conversation list and the My conversations page show no Chat Agent / Coding Agent switch; a new conversation starts with the last used or default agent, its picker lists every Chat Agent and Coding Agent, the web search button appears only while a Chat Agent is chosen, and the chosen agent answers the first message."
  },
  {
    "key": "agent-chat.default-agent",
    "title": "A user chooses their default chat agent",
    "expected": "The My default chat agent menu lists the system default and, by name, only the Chat Agents and Coding Agents the user may chat with; a default saved before Chat Agents existed shows as the first Chat Agent, and a new conversation starts with the chosen agent.",
    "permission": true
  },
  {
    "key": "agent-chat.open",
    "title": "A user opens and reads a long existing conversation",
    "expected": "In the side panel and the conversations workspace, at 1440px and 390px wide, the conversation shows the retained transcript for the selected thread; its scrollbar runs along the right edge of the panel or column from below the header to above the message box, messages keep about 16px of space from the scrollbar, the message box stays visible, and the page has no horizontal scrollbar.",
    "permission": true
  },
  {
    "key": "agent-chat.resume",
    "title": "A user continues a conversation on their Runner",
    "expected": "A follow-up receives a reply that uses the previous turn in the same conversation.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.rename",
    "title": "A user renames a conversation",
    "expected": "The conversation list shows the updated title after refresh.",
    "permission": true
  },
  {
    "key": "agent-chat.archive",
    "title": "A user archives a conversation",
    "expected": "The conversation leaves the active conversation list.",
    "permission": true
  },
  {
    "key": "agent-chat.restore",
    "title": "A user restores an archived conversation",
    "expected": "The conversation appears in the active list again.",
    "permission": true
  },
  {
    "key": "agent-chat.remove",
    "title": "A user deletes a disposable conversation",
    "expected": "The deleted conversation no longer appears in the user's list; deleting the open conversation, archived or not, from its row in My conversations returns to the list instead of a missing page.",
    "permission": true
  },
  {
    "key": "agent-chat.share",
    "title": "A user shares a conversation for reading",
    "expected": "The named recipient can open the shared transcript, sees the same agent name and availability as the owner, and cannot send a message in it.",
    "permission": true
  },
  {
    "key": "agent-chat.unshare",
    "title": "A user removes a conversation share",
    "expected": "The removed recipient can no longer open that conversation through the share.",
    "permission": true
  },
  {
    "key": "agent-chat.send",
    "title": "A user asks an agent a question",
    "expected": "The conversation shows the submitted message and the agent's reply in the thread.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.send-with-backup-model",
    "title": "A user continues a conversation after its selected model service becomes unavailable",
    "expected": "The first available model in the conversation’s allowed list replies in the existing thread."
  },
  {
    "key": "agent-chat.send-without-available-model",
    "title": "A user sends a message when none of the conversation’s allowed models are available",
    "expected": "The send request returns the error reason MODEL_UNAVAILABLE."
  },
  {
    "key": "agent-chat.business-data-read",
    "title": "A user asks the built-in agent to look up business data",
    "expected": "The answer identifies the requested record from the business data available to the signed-in user.",
    "permission": true
  },
  {
    "key": "agent-chat.business-endpoint-closed",
    "title": "A user asks the built-in agent about data behind a closed endpoint",
    "expected": "The reply explains that the endpoint is closed to the agent and gives no result for the requested data.",
    "permission": true
  },
  {
    "key": "agent-chat.usage",
    "title": "A user checks usage for a resumed agent conversation",
    "expected": "Conversation usage shows the latest reported context window and the estimated cost of recorded tokens once at the configured model prices. Each resumed Codex reply counts only its own requests, and the AI usage report and CSV and JSON exports agree with the sum of the replies.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.queue",
    "title": "A user queues a follow-up while an agent is working",
    "expected": "The follow-up is listed as queued for the selected conversation.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.withdraw",
    "title": "A user withdraws a queued conversation message",
    "expected": "The withdrawn message is no longer eligible for delivery.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.resend",
    "title": "A user resends an unsuccessful agent request",
    "expected": "A new attempt appears for the intended message.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.approve",
    "title": "A user responds to an agent approval request",
    "expected": "The recorded decision controls whether the waiting action continues.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.finalize",
    "title": "A user closes the current conversation work",
    "expected": "The completed work is reflected as finished in the conversation.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.ollama-cloud-search",
    "title": "A user researches a topic with an Ollama Cloud Chat Agent",
    "expected": "With web search enabled for a Chat Agent using an Ollama Cloud service configured at https://ollama.com/api with a valid service key, the conversation shows search findings and source links for a public query."
  },
  {
    "key": "agent-chat.switch-chat-agent-search",
    "title": "A user switches a conversation to a Chat Agent that does not allow web search",
    "expected": "After choosing that agent in the conversation's picker, the web search button shows off and cannot be turned on, and the next reply comes from the chosen agent's model without searching the web."
  },
  {
    "key": "agent-chat.switch-agent",
    "title": "A user chooses another agent for a conversation",
    "expected": "The conversation displays the new agent as the selected participant.",
    "permission": true
  },
  {
    "key": "agent-chat.switch-runtime",
    "title": "A user switches an idle Coding Agent conversation to another runtime",
    "expected": "Choosing another online runtime asks for confirmation and marks the switch pending; after the next message the conversation shows the new runtime and its run happens there, and the choice is unavailable while the agent works or the conversation is archived.",
    "permission": true,
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.seen",
    "title": "A user reads an unread conversation",
    "expected": "The unread state clears for that user.",
    "permission": true
  },
  {
    "key": "agent-chat.config",
    "title": "A user changes conversation options",
    "expected": "The saved options are shown when the conversation is reopened.",
    "permission": true
  },
  {
    "key": "agent-chat.refresh-models",
    "title": "A conversation owner switches an existing scoped conversation to a newly enabled model",
    "expected": "After the application confirms that the historical conversation's model list came from its registered scopes, refreshing through the configuration API shows the newly enabled model alongside the original prompt and tools.",
    "permission": true
  },
  {
    "key": "agent-chat.preferences",
    "title": "A user changes their chat preferences",
    "expected": "Personal settings › Agent shows the default agent, reasoning effort and runtime preference as rows of one Preferences card, and shows the chosen values on the next visit.",
    "permission": true
  },
  {
    "key": "agent-chat.settings",
    "title": "An administrator changes application chat settings",
    "expected": "The saved chat policy appears in Chat Settings.",
    "permission": true
  },
  {
    "key": "agent-chat.attach",
    "title": "A user adds a document to a draft message",
    "expected": "The draft shows the intended file name before sending.",
    "permission": true
  },
  {
    "key": "agent-chat.remove-attachment",
    "title": "A user removes a file from a draft message",
    "expected": "The file disappears from the draft's attachment list.",
    "permission": true
  },
  {
    "key": "agent-chat.context-only",
    "title": "A user asks the agent from a page that hands over only its context",
    "expected": "The chat panel opens on a new conversation showing only the page's context chip and an empty message box, without the \"What can … do for you?\" introduction; starting another new conversation, in the panel or on My conversations, shows the introduction again."
  },
  {
    "key": "agent-chat.page-link",
    "title": "A user opens a conversation from its link",
    "expected": "The conversation's /chat/<id> link opens My conversations across the full content width with that conversation selected, the breadcrumb reads My conversations › its title, and the details column stays hidden until the user shows it; that choice is kept on the next visit. In an application without the My conversations list, the link opens the conversation as a page of its own."
  },
  {
    "key": "agent-chat.find",
    "title": "A user finds a conversation in My conversations or the side panel's history",
    "expected": "Both lists show Chat Agent and Coding Agent conversations together; search matches titles and message text, filtering by any agent, a Chat Agent included, leaves only that agent's conversations, the source filter narrows the list, each row names its agent, and Archived at the foot of the list switches to archived conversations and back."
  },
  {
    "key": "agent-chat.dock-from-page",
    "title": "A user moves a full-page conversation to the side panel",
    "expected": "Whether My conversations was opened from another page, from a link or after a refresh, Open in side panel returns to the page the user came from (or Home) with the side panel open and showing the same conversation."
  },
  {
    "key": "agent-chat.page-one-composer",
    "title": "A user presses the Agent button or ⌘J / Ctrl+J on My conversations",
    "expected": "The side panel stays closed and the Agent button shows as active; the button and the shortcut move the focus to the page's message box without changing the address or adding a browser history entry where the message box already shows, and open a new conversation first when only the list shows on a phone. On a shared conversation's read-only snapshot the button is disabled and says why, and the shortcut does nothing; no second chat window or message box appears."
  },
  {
    "key": "agent-chat.open-full-page",
    "title": "A user continues a panel draft on the full page",
    "expected": "Open full screen shows My conversations with the draft's text and attached files in the message box, each file uploaded only once, and the side panel closed; while a message is still being sent the button is disabled and says why."
  },
  {
    "key": "agent-chat.panel-width",
    "title": "A user resizes the side panel",
    "expected": "Dragging the panel's left edge changes its width, which is kept after a reload; between 768px and 1279px wide the open panel covers the right side of the page instead of narrowing it, and a panel opened expanded by a link offers Restore panel."
  },
  {
    "key": "agent-chat.my-usage",
    "title": "A user checks the usage of their own runs",
    "expected": "Personal settings › Agent shows the runs, tokens (cache reads and writes included) and estimated cost of the last 30 days, a row per agent, and a note when some runs had no price; with no runs it says so, and the figures stack on a phone."
  },
  {
    "key": "agent-chat.my-runtimes",
    "title": "A user reviews the runtimes they added",
    "expected": "Personal settings › Agent lists each runtime the user added with its status (such as Busy, Low disk, Waiting for update or Upgrade required) and version, marks the ones shared with the team, and shows Add a runtime only to users who may open Runtimes settings; others are told to ask an administrator.",
    "permission": true
  },
  {
    "key": "agent-chat.panel-choices",
    "title": "A user picks the agent or model for a conversation in the side panel",
    "expected": "The side panel shows only the conversation title and its buttons on one header row, with a Coding Agent conversation's agent and runner in the composer toolbar, and the agent picker once, in the composer toolbar beside the attach and web search buttons, as on the full-page view; in a new and an existing conversation the picker opens the same plain list of agents with no search box or headings, an agent that cannot answer shows grayed out with a short reason and cannot be clicked even when it is the current one, a long name truncates so the reason and the check stay visible, and the chosen agent answers the next message."
  },
  {
    "key": "agent-chat.by-id",
    "title": "An application starts a conversation with a specific Chat Agent",
    "expected": "The conversation shows the selected Chat Agent and uses its model and reasoning defaults. An unauthorized, unavailable, or conflicting selection gives an error without creating a conversation.",
    "permission": true
  },
  {
    "key": "agent-chat.shared-choice",
    "title": "A member continues with the same agent across the chat panel and My conversations",
    "expected": "Both views default to the agent the member most recently used to start a conversation, even after a reload, as long as that agent is still available. A manual selection takes precedence for the current draft."
  }
]
```
