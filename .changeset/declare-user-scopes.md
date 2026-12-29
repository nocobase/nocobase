---
'@nocobase/app-plugin-users': minor
'@nocobase/app-plugin-department': patch
---

Let plugins declare user scope types with `declareUserScope()` while registering their providers, so commands can check conditions without starting the application. Department declares its leader and member conditions this way.
