---
"@nocobase/app-plugin-agents": patch
---

Reuse runner selection diagnostics and prepared subject data for model fallback. Read PostgreSQL collection definitions, including those declared by subjects and mounts, before locking the agent. Abort cancelled run claims before dispatch. Prepare and batch knowledge snapshot reads separately from recording the snapshot.
