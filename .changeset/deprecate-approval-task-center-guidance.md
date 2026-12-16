---
'@nocobase/app-cli': patch
'@nocobase/app-skills': patch
---

Mark `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` as deprecated in the application development Skill and stop directing agents to probe or install them for new applications or features. Emit deprecation warnings from `nocobase plugin register` and `nocobase plugin inspect` when a plugin declares `nocobase.pluginPolicy: "deprecated"`, and include optional `plugin.pluginPolicy` in `plugin inspect --json` output.
