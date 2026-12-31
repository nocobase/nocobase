---
'@nocobase/app-server': patch
'@nocobase/app-skills': patch
'@nocobase/app-plugin-knowledge': patch
---

`nocobase openapi check` reports a route whose derived CLI command would form a group of its own beside the groups the other routes of its tag name with `cliRoute({ command })`, as `users get` did beside `user list`, and says which `cliRoute({ command })` to add. The app and plugin development Skills describe the rule. The Knowledge index settings commands move from the separate `knowledge` group into `kb`: `kb indexing settings get|set`, `kb indexing status`, `kb indexing rebuild`, `kb indexing retry`, `kb indexing instance list` and `kb embedding-model list`.
