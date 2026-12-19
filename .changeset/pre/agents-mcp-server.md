---
'@nocobase/app-plugin-agents': minor
'@nocobase/app-server': patch
---

Add MCP access, an MCP server for external AI clients: clients such as Claude Code, Cursor, Codex and OpenCode connect to `/api/mcp` with an API key and use the application's business API through three tools (`list_modules`, `list_actions`, `invoke_action`), each call running with the caller's role permissions, row-level rules and key scope. It is off by default. The MCP entry of System settings (MCP access) turns it on, limits it to reads and chooses the modules it exposes, group by group, and the account menu's "Use in MCP client" shows the endpoint, each client's configuration and a prompt any other coding agent can follow to add the server, leaving the API key for the person to fill in. Request logs name MCP calls `mcp`.
