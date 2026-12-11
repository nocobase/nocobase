---
name: Database Explorer refresh does not reread metadata files
description: Refresh drops cached Collection definitions, but a directory metadata store keeps the JSON documents it read until the application restarts.
type: feedback
modified: 2026-12-11
---

Database Explorer's Refresh (`?refresh=true`) calls `connection.collections.invalidate()`, which makes a changed table or column show at once. An external connection's directory metadata store (`database/<connection>/metadata/*.json` or a configured `metadataStore` directory) caches the documents it has read for the life of the process, so an edited title, description, enum or relation in those files shows only after a restart.

**Why:** While building a browser fixture, edited metadata files kept producing the old `COLLECTION_UNRESOLVABLE` answer after Refresh; only a restart picked them up. It looked like a broken refresh.

**How to apply:** Restart `pnpm dev` after editing metadata JSON for a browser check, and verify Refresh with a physical change (add a column) instead. Changing the cache lifetime belongs in the database library (`packages/libs/db`), not in the Explorer.
