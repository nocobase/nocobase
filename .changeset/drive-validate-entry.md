---
'@nocobase/drive': patch
---

Export `parseDriveDiskConfig` and `DriveDiskConfigError` from the browser-safe `@nocobase/drive/validate` entry, so a settings form can check a disk configuration with the drivers' own rules before saving it.
