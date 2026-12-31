---
name: Stale stored grants stop a development server from starting
description: In development, start-up throws on a stored grant that no longer applies; to see Permission check's Configuration health with problems, write the stale grant while the server already runs.
type: feedback
modified: 2026-12-14
---

`AuthorizationProvider.start()` runs `storedGrantProblems()` and, outside production, `reportStoredGrants` throws, so `pnpm dev` (and its automatic server restarts after a server file changes) fails to boot while any Permission Set stores an action or resource nobody declares. Production only warns.

**Why:** While verifying the Configuration health tab, a stale grant written into `authorization_permission_sets.grants` (SQLite stores it as a JSON string inside a JSON string) made the next watch restart crash, and the page was unreachable until the database was restored.

**How to apply:** Back up `storage/database.sqlite` first, write the stale grant only after the server is up and stop editing server files while it is there, then remove it before restarting.
