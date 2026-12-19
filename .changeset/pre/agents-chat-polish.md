---
'@nocobase/app-plugin-agents': minor
---

Improve the chat panel and conversation pages: the panel reopens where the same person left it after a reload and forgets it on sign-out or a change of person; the panel's conversation list gains an "Open full screen" button and is replaceable as `PanelHistoryHeader`; `agents({ icon })` sets the chat's icon, and the header button reads "Open chat" / "Close chat"; Chinese copy says 对话 for conversations throughout; an online conversation's full page no longer repeats its agent under the title; a tool step registered with only a `label` no longer shows the raw tool name, and `label` also accepts a function or a translation key that follows the language; unread conversations show one dot after the title instead of a "New reply" tag, warnings use the theme's `--status-warning`, and the current and hovered rows use the navigation's colors; settings tags render as the standard `Badge`.
