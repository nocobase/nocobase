---
'@nocobase/app-plugin-approvals': patch
'@nocobase/notification': patch
---

Approval notifications follow the application's enabled notification channels that can reach individual people by default, instead of a fixed list, and copies follow the same defaults as every other event. Group robots are left out both on the Notifications tab and when sending, so they no longer leave skipped records. The Notifications tab tells loading, failed and missing channels apart. A registered channel type tells whether it reaches users with `reachesUsers`.
