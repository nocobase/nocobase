---
'@nocobase/app-skills': patch
---

Document that the plugin development testing example is validated in an isolated temporary directory rather than as a workspace member, preventing `node_modules` symlinks from being created under `.agents/skills/`.
