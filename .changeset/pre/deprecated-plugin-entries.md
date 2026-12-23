---
'@nocobase/app-server': patch
'@nocobase/app-cli': patch
'@nocobase/app-plugin-foundation': patch
'@nocobase/app-plugin-scheduler': patch
'@nocobase/app-skills': patch
---

Let a plugin list exported entries it has deprecated in `nocobase.deprecatedEntries`. The plugins page and `plugin inspect` no longer report such an entry as missing, `plugin register` no longer writes it, and applications that still register it keep working. The Scheduled jobs plugin declares its `./cli` entry deprecated, so new applications no longer see it reported as only partly enabled.
