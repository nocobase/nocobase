---
'@nocobase/app-plugin-approvals': patch
---

Derive default approval notification channels from the system's enabled user-reachable notification channels instead of a hardcoded list, and remove the default email exclusion on copy (`cc`) events so every event follows the same application defaults.
