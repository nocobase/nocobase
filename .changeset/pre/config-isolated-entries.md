---
'@nocobase/app-server': minor
---

Let a configuration section mark a group of named entries as `isolated`, so an error in one entry is a warning at startup and on reload instead of stopping the application, while `config check` still reports it and saving a new invalid value is still refused.
