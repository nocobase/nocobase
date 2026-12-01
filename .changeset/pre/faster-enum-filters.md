---
"@nocobase/db-postgres": patch
"@nocobase/db-mysql": patch
"@nocobase/db-mssql": patch
"@nocobase/app-plugin-agents": patch
"@nocobase/app-plugin-scheduler": patch
---

Allow indexed enum equality lookups while preserving case-sensitive filtering under the supported default collations. Add indexes for agent session lookups by subject and scheduler occurrence reconciliation by status.
