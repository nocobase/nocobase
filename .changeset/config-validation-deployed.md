---
'@nocobase/app-server': minor
---

A configuration validator can read what the deployment alone sets with `context.deployed(path)`, the value from `config.yml` and the environment before a store override or a code default applies, so it can check the deployment's own settings even where a value saved at runtime replaces them.
