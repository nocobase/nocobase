---
function: MCP access for external AI clients
---

```json
[
  {
    "key": "mcp-server.enable",
    "title": "An administrator turns on MCP access from the MCP entry of System settings",
    "expected": "The System settings menu shows MCP as a top-level entry that opens the MCP access page; after Enable MCP access is saved, the page shows Enabled and an MCP client connecting to the endpoint with an API key lists the list_modules, list_actions and invoke_action tools; while off, the endpoint answers 404.",
    "permission": true
  },
  {
    "key": "mcp-server.connect-api-key",
    "title": "A member with the Use MCP permission connects Claude Code or Cursor with an API key",
    "expected": "The client connects with either Authorization: Bearer or X-API-Key, lists the modules the member may use and invokes a business action whose result matches what the member sees in the application; a key limited to chosen permissions lists only the actions those permissions name and it can actually invoke, and a module with none of them left is not listed.",
    "permission": true
  },
  {
    "key": "mcp-server.row-level-isolation",
    "title": "Two members with different data scopes list the same records through MCP",
    "expected": "Each member receives only the records their role's row-level rules allow, and an update to a record outside their scope is refused as it is in the application.",
    "permission": true
  },
  {
    "key": "mcp-server.refuse-without-use",
    "title": "A member without the Use MCP permission, or a client without an API key, calls the endpoint",
    "expected": "A client without an API key, even one sending a signed-in browser session, is answered 401 and a member without the permission 403; the account menu does not offer Use in MCP client to that member.",
    "permission": true
  },
  {
    "key": "mcp-server.read-only",
    "title": "An administrator turns on read-only operations only",
    "expected": "At once, MCP clients are offered only reading actions and an attempt to change data is refused, while the settings page strikes through the write actions of each module.",
    "permission": true
  },
  {
    "key": "mcp-server.modules",
    "title": "An administrator closes a business module and a system module",
    "expected": "Business and system modules are all checked when the server is first turned on; after unchecking one of each and saving, MCP clients no longer see or invoke either module's actions, and new modules are open until closed. Both groups can be open at once; each group's checkbox shows all, some or none checked and switches only that group without folding it, a search opens the matching groups and locks their group checkboxes, a module row shows no description, and hovering an action in View actions shows what it does.",
    "permission": true
  },
  {
    "key": "mcp-server.settings-read-only-access",
    "title": "A member who may read but not manage the MCP access settings opens the page",
    "expected": "The page shows the settings, endpoint and modules with a notice and every control and checkbox disabled, still lets the member fold and unfold the module groups, and offers no save.",
    "permission": true
  },
  {
    "key": "mcp-server.connect-dialog",
    "title": "A member opens Use in MCP client from the account menu",
    "expected": "The dialog shows the endpoint, a link to API keys and copyable configuration for Claude Code, Cursor, Codex and OpenCode, and a copyable generic prompt that has any other coding agent configure the endpoint with an API key placeholder, tell the person which file and field to fill their key into, and connect only after they have, never asking for the key; when the server is off it says so and offers a manager Enable MCP access now.",
    "permission": true
  },
  {
    "key": "mcp-server.large-results",
    "title": "An MCP client asks for a large page of records",
    "expected": "The page size is lowered to 50 and an answer longer than 64 KB is cut with a notice asking for less.",
    "permission": true
  }
]
```
