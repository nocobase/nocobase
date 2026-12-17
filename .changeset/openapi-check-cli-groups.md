---
'@nocobase/app-server': patch
'@nocobase/app-skills': patch
---

`nocobase openapi check` reports a route that leaves its CLI command to be derived from a tag whose other routes name theirs with `cliRoute({ command })`, since the CLI and MCP would list it as a separate group (`users get` beside `user list`), and says which `cliRoute({ command })` to add. The app and plugin development Skills describe the rule.
