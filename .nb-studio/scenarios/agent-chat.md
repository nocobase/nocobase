---
function: Agent conversations
---

```json
[
  {
    "key": "agent-chat.create",
    "title": "A user starts an agent conversation",
    "expected": "A new conversation owned by the user appears in the conversation list.",
    "permission": true
  },
  {
    "key": "agent-chat.pick-chat-agent",
    "title": "A user starts a chat with a Chat Agent they choose",
    "expected": "The chat panel lists by name only the enabled Chat Agents the user may chat with, the reply in the new conversation comes from the chosen agent's provider and model, and the conversation's agent tag, the reply's author and the conversation details all show the agent's name."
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
    "key": "agent-chat.mode-switch",
    "title": "A user switches the chat panel between Chat Agents and Coding Agents",
    "expected": "With both kinds configured, the panel's switch reads Chat Agent or Coding Agent, and choosing one shows that kind's new conversation and history."
  },
  {
    "key": "agent-chat.default-agent",
    "title": "A user chooses their default chat agent",
    "expected": "The My default chat agent menu lists the system default and, by name, only the Chat Agents and Coding Agents the user may chat with; a default saved before Chat Agents existed shows as the first Chat Agent, and a new conversation starts with the chosen agent."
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
    "expected": "The deleted conversation no longer appears in the user's list.",
    "permission": true
  },
  {
    "key": "agent-chat.share",
    "title": "A user shares a conversation for reading",
    "expected": "The named recipient can open the shared transcript but cannot send a message in it.",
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
    "key": "agent-chat.usage",
    "title": "A user checks usage for a resumed agent conversation",
    "expected": "Conversation usage shows the latest reported context window and the estimated cost of recorded tokens once at the configured model prices.",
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
    "title": "A user chooses another Runner for a conversation",
    "expected": "The next run targets the selected eligible Runner.",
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
    "key": "agent-chat.config",
    "title": "A user changes conversation options",
    "expected": "The saved options are shown when the conversation is reopened.",
    "permission": true
  },
  {
    "key": "agent-chat.preferences",
    "title": "A user changes their chat preferences",
    "expected": "The user's chat settings show the chosen preferences on the next visit.",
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
    "key": "agent-chat.process-collapsed",
    "title": "A user reads a finished reply that reasoned and ran several commands",
    "expected": "The reasoning and commands take one summary line such as \"Thought 2 times · Ran 2 commands · Read 1 file\", and the final answer is visible on the first screen.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.process-expand",
    "title": "A user opens a reply's process to see what the agent did",
    "expected": "Each thought and tool call is one row in time order with how long it took when the run recorded it; a thought opens to its full text and a command opens to its output in a terminal box without literal \\n or JSON wrappers.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.process-live",
    "title": "A user watches the agent work",
    "expected": "The current process group stays open with the running step spinning and the thought being written shown in full, and folds into one line when the reply finishes.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.process-failed",
    "title": "A user sees a reply in which a command failed",
    "expected": "The process group opens by itself, the failed row is red with its exit code, and the folded summary line still shows the exit code.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.process-edit",
    "title": "A user checks what the agent changed in files",
    "expected": "Each edit row shows its added and removed line counts and opens to a diff, without the tool's own \"file has been updated\" receipt.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.approval-card",
    "title": "A user decides on a call that waits for approval",
    "expected": "An amber card outside the process group shows the command with Approve and Deny; after deciding, one receipt line says the user approved or denied it, with the reason given for a denial.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.run-failed",
    "title": "A user sees a reply that stopped because its run failed",
    "expected": "A Reply failed card with a red icon gives the reason; when the run's record shows the agent never took the message, Retry starts it again with the same message, files and page context and the new reply appears below the card; otherwise the card says to send the message again and offers the run log.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.reply-failed",
    "title": "A user sees a Chat Agent reply fail",
    "expected": "One Reply failed card with a red icon stands where the reply would be, giving the reason when there is one and otherwise only the reminder that some actions may have completed; nothing repeats it below the messages or above the composer; only the latest card offers Resend, which sends the last message again, while an earlier failed reply keeps its card without buttons."
  },
  {
    "key": "agent-chat.reply-unconfirmed",
    "title": "A user sees a reply whose connection dropped before its result was confirmed",
    "expected": "A Result not confirmed card with an amber icon says to refresh history first and offers only two buttons, Refresh history as the main one and Resend beside it; it also takes the place of Reply failed or Cancelled when actions the reply started may have completed; Refresh history reloads the saved messages."
  },
  {
    "key": "agent-chat.reply-cancelled",
    "title": "A user stops a Chat Agent reply",
    "expected": "What the reply wrote stays, followed by a Cancelled card with a grey icon reminding that some actions may have completed, with Resend."
  },
  {
    "key": "agent-chat.business-tool-step",
    "title": "A user reads a reply that used an application tool registered with a label and summary",
    "expected": "The call appears in the process group as the tool's label followed by its one-line summary."
  },
  {
    "key": "agent-chat.sub-agent",
    "title": "A user checks what a sub-agent did for a reply",
    "expected": "A sub-agent card shows the task, its status, how long it took and, when the runtime reports them, how many steps it took, and opens to those steps; without the run's events it shows the task, status and conclusion only.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.approval-special-tool",
    "title": "A user approves a todo list or sub-agent call that waits for approval",
    "expected": "The call shows the amber approval card with Approve and Deny instead of a plan or sub-agent card.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.long-message",
    "title": "A user sends a long log and reads it back in the conversation",
    "expected": "The user's long message shows as a short preview with a fading edge and Show more; it opens fully and folds again with Show less, returning to the start of the message."
  },
  {
    "key": "agent-chat.long-answers",
    "title": "A user rereads a conversation with several long agent answers",
    "expected": "Only the latest answer shows in full, also while it is written; each earlier answer taller than about 400px shows as a preview that opens with Show more and folds again with Show less, returning to its start, and an answer that was on screen when a newer one arrived stays whole until the conversation is opened again."
  },
  {
    "key": "agent-chat.reply-status",
    "title": "A user follows a reply from the queue to its end",
    "expected": "Only one status shows at a time: the reply's stage line while queued, starting and thinking, then the open process group marked In progress while tools run; it folds while the text is written, no Copy action appears until the reply has finished with text, and the turn line with time and tokens closes it; messages are 16px apart.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.message-actions",
    "title": "A user copies, edits or regenerates a message from its action row",
    "expected": "Under each message one row shows the time it was sent in the interface language (\"7:42 AM\" today, \"Oct 30, 7:16 AM\" earlier this year, \"Dec 2, 2025, 6:05 PM\" before; the full date with weekday and seconds on hover) followed by small gray icons: Copy then Edit under the user's message on the right, Copy then Regenerate under the agent's answer on the left above its turn line; on a desktop the row stays invisible but keeps its height until the message is hovered, on a phone it is always shown."
  },
  {
    "key": "agent-chat.first-open",
    "title": "A user opens the Agent panel for the first time after loading a page",
    "expected": "The panel's outline appears right after the click, beside the page on a desktop and full screen on a phone, then shows the new conversation with its message box ready."
  },
  {
    "key": "agent-chat.first-open-history",
    "title": "A user picks an existing conversation from the Agent panel right after loading a page",
    "expected": "The panel's conversation list shows the user's own conversations, and choosing one shows its title and transcript in the panel.",
    "permission": true
  },
  {
    "key": "agent-chat.deny-native",
    "title": "A user denies a native agent tool request",
    "expected": "The transcript shows the denial with the operation summary or tool name, followed by the reason if supplied, and keeps the same receipt when the conversation is reopened.",
    "permission": true
  },
  {
    "key": "agent-chat.runner-offline",
    "title": "A user finds out why a Runner reply was interrupted",
    "expected": "The failure card explains that the Runner went offline.",
    "requires": ["runner"]
  },
  {
    "key": "agent-chat.model-failure",
    "title": "A user diagnoses a failed model reply",
    "expected": "The failure card shows a category and what to do next, including checking the account quota or spending limit when quota is exhausted. Provider error codes are available only to model service administrators in their own conversations.",
    "permission": true
  },
  {
    "key": "agent-chat.native-interruption",
    "title": "A user sees that a native Agent reply stopped unexpectedly",
    "expected": "The failure card reports that the reply stopped without showing model advice, internal error details, or actions unavailable for that reply."
  },
  {
    "key": "agent-chat.full-tool-output",
    "title": "A user reads past a long tool output preview",
    "expected": "The full saved output, including a long single line, opens while the Runner is still working and in reopened history. It replaces the preview and starts with a truncation notice if the output exceeded 64 KB. Closing it restores the preview.",
    "permission": true,
    "requires": ["runner"]
  }
]
```
