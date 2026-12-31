---
'@nocobase/backup': patch
'@nocobase/app-server': patch
'@nocobase/app-skills': patch
'@nocobase/app-cli': patch
---

Limit hosted tenant PostgreSQL backups and restores to the tenant's configured schema and reject restores to a different schema.
