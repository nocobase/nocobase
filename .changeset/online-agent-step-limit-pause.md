---
'@nocobase/app-plugin-agents': patch
---

Show a Chat Agent turn that reaches its step limit as paused with a Continue button instead of a failed reply, and let the virtual shell write to `/dev/null` so `2>/dev/null` and `> /dev/null` no longer stop the whole command.
