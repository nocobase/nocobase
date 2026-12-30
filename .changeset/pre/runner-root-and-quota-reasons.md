---
'@nocobase/agent-protocol': patch
'@nocobase/agent-runner': patch
'@nocobase/app-plugin-agents': patch
---

Report Claude Code as unavailable, with the reason and the fix, when it refuses to run because the runner's user is root; a root user that Claude Code accepts, such as in a sandbox, keeps working. A spent allowance or an empty prepaid balance that a service answers with a 429, 401 or 402 now ends the run as out of quota instead of being retried or reported as a sign-in problem. A Codex run that fails while Codex checks its ChatGPT workspace is reported as a network or a sign-in problem instead of an unknown error. When several runners cannot run a tool, one that only needs a sign-in is reported before one that runs as root.
