---
'@nocobase/app-cli': patch
---

Keep the TypeScript standard library in production builds so plugins using the `typescript6` alias can resolve built-in globals during runtime type checks.
