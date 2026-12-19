---
'@nocobase/app-plugin-agents': patch
---

Show the agent picker in the composer's toolbar in the chat side panel as on the full-page view, keep the panel's header on one row with a conversation's agent and runner in the composer's toolbar, and list agents in one plain list without search, headings or gaps in both new and existing conversations, keeping an agent that cannot answer visible but disabled with the reason, even when it is the current one, and truncating a long name so the reason and the check stay visible. Remove the Chat Agent / Coding Agent switch from the side panel, its conversation list and the conversations page: the lists show every conversation and filter by any agent, a Chat Agent included, and a new conversation offers every agent, starting with the last used or default one, so the agent picked decides what it can do.
