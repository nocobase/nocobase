---
'@nocobase/app-plugin-file': patch
'@nocobase/db': patch
'@nocobase/db-postgres': patch
---

Speed up PostgreSQL cluster readiness checks by inspecting file collections in batches, including collections created by older applications.
