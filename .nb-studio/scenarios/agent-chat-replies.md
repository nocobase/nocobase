---
function: Agent conversation replies
---

```json
[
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
    "key": "agent-chat.step-limit-continue",
    "title": "A user continues a Chat Agent reply that paused at its step limit",
    "expected": "The reply shows a Paused card that says the turn reached its step limit and its conversation and tool results are kept, with Continue instead of Resend. In a conversation that can no longer take messages, Continue is disabled. Continue sends a new message, and the agent goes on from the tool results it already has without redoing them."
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
