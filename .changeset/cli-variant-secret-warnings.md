---
'@nocobase/app-cli': patch
'@nocobase/app-plugin-config': patch
---

Check secrets against the proposed provider type in `config set` so the CLI warns about shell history and catches environment variable names before saving. Document how to replace an entire entry when switching types in settings routes.
