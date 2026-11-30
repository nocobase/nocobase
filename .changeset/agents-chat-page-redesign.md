---
'@nocobase/app-plugin-agents': minor
---

Redesign the chat page: the conversation list shows each conversation's agent, newest message and status by date, with search, status segments and counts, a "Shared with me" group and the archived conversations at its foot; the conversation header shows its status, agent, model or runner and start time; the page opens the newest conversation beside the list; messages sit in a narrower column. Add `GET /api/agents/sharedConversations` for the snapshots shared with the caller, and an opt-in `include=preview` on the conversation list for each conversation's newest message, redacted.
