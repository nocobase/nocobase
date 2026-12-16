---
'@nocobase/app-plugin-agents': minor
'@nocobase/app-server': patch
---

Add an MCP Server: external AI clients such as Claude Code, Cursor and Claude Desktop connect to `/api/mcp` with an API key and use the application's business API through three tools (`list_modules`, `list_actions`, `invoke_action`), each call running with the caller's role permissions, row-level rules and key scope. It is off by default. System settings › AI › MCP Server turns it on, limits it to reads and chooses the modules it exposes, and the account menu's "Use in MCP client" shows the endpoint and each client's configuration. Request logs name MCP calls `mcp`.
