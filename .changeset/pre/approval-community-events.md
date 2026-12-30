---
'@nocobase/app-plugin-approvals': minor
---

Show the events of an approval version read-only in the community edition, on the version page's Events tab and in each step's details, and export the event components for extensions. `approvals check --offline`, `build`, `verify` and `test` now accept people conditions that other plugins declare, such as department leaders. `ExtensionAccessFlag` no longer includes `remove`; deleting approvals has its own permission.
