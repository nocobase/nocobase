---
'@nocobase/app-plugin-user-sync': patch
---

Refuse to write a sync that was not confirmed when the connection of its source is no longer the one it was read with. Until now only another authenticator or external ID was noticed, not another server, password or key. What was read for such a sync is removed as soon as the application learns of the change, also when the authenticator was changed in Authentication or the settings changed while the application was down, and the page still says why the sync ended.
