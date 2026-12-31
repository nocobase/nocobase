---
'@nocobase/agent-runner': minor
'@nocobase/agent-protocol': minor
---

Install a code host's official CLI (gh, glab, gt or gitee) into the runner's own directory the first time a run calls one the machine lacks, checked against its published SHA-256, without delaying runs that never call it. A failed installation fails only that call, with the reason and how to install it by hand. Add `nocobase-runner host-tools install <github|gitlab|gitea|gitee>`, show each CLI's state in `nocobase-runner status`, and report it in heartbeats as the optional `hostTools`.
