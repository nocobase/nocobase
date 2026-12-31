---
"@nocobase/app-cli-client": minor
"@nocobase/app-cli-distribution": minor
"@nocobase/app-server": minor
"@nocobase/app-plugin-agents": minor
"@nocobase/app-skills": patch
---

Add runtime external CLI access configuration under **System settings › AI › CLI** (`/settings/cli`), allowing administrators to enable or disable external CLI access (off by default), enforce read-only mode, customize the active CLI command name and display name without rebuilding the tarball, and control open modules while keeping hosted runtimes, online agents, and MCP unaffected. Running `<command> update` follows a renamed command even at the same version and keeps people signed in.
