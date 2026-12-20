---
'@nocobase/app-plugin-organization': patch
'@nocobase/app-skills': patch
'@nocobase/app-cli': patch
---

Mark `@nocobase/app-plugin-organization` as `deprecated` (`nocobase.pluginPolicy: "deprecated"`) in its package manifest, README, and Agent Skill, update application development and upgrade Skills to recommend `@nocobase/app-plugin-department` for new applications, and add a Department replacement hint when `nocobase plugin register` rejects first-time registration of `@nocobase/app-plugin-organization` or `@nocobase/app-plugin-organization-pro`.
