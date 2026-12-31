---
function: MCP access for external AI clients
---

```json
[
  {
    "key": "mcp-server.enable",
    "title": "An administrator turns on MCP access from the MCP entry of the AI submenu in System settings",
    "expected": "The System settings menu shows MCP inside the AI submenu and opens the MCP access page; after Enable MCP access is saved, the page shows Enabled and an MCP client connecting to the endpoint with an API key lists the list_modules, list_actions and invoke_action tools; while off, the endpoint answers 404.",
    "permission": true
  },
  {
    "key": "mcp-server.grant-client",
    "title": "An administrator grants MCP client access independently of server settings",
    "expected": "The saved role shows Use MCP under Business operations next to Application CLI. The MCP row in System settings offers only View settings and Manage settings alongside page entry.",
    "permission": true
  },
  {
    "key": "mcp-server.scope-key",
    "title": "A key issuer limits MCP client access on a personal or system API key",
    "expected": "Use MCP is selectable under Business operations. With the required role permissions, the saved key can list MCP tools only when that action is included. Manage settings is a separate high-risk operation that Use MCP does not include.",
    "permission": true
  },
  {
    "key": "mcp-server.inspect",
    "title": "An administrator checks why a member can connect to MCP or change its settings",
    "expected": "Permission check shows Use MCP, View settings, and Manage settings separately with the effective grants for the selected member.",
    "permission": true
  },
  {
    "key": "mcp-server.upgrade",
    "title": "An administrator upgrades an app with existing MCP permissions",
    "expected": "Existing roles and personal and system keys retain their previous MCP access. Connecting to MCP still grants no settings access, and configuration access alone still cannot connect.",
    "permission": true
  },
  {
    "key": "mcp-server.connect-api-key",
    "title": "A member with the Use MCP permission connects Claude Code or Cursor with an API key",
    "expected": "The client connects with either Authorization: Bearer or X-API-Key, lists the modules the member may use and invokes a business action whose result matches what the member sees in the application; a key limited to chosen permissions lists only the actions those permissions name.",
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
    "expected": "Business and system modules are all checked when the server is first turned on; after unchecking one of each and saving, MCP clients no longer see or invoke either module's actions, and new modules are open until closed. Both groups can be open at once; each group's checkbox shows all, some or none checked and switches only that group without folding it, a search opens the matching groups and locks their group checkboxes, and one click on the clear button in the search box lists every module again with each module still checked or unchecked as before, a module row shows no description, and hovering an action in View actions shows what it does.",
    "permission": true
  },
  {
    "key": "mcp-server.settings-read-only-access",
    "title": "A member with View settings reviews the MCP configuration",
    "expected": "The MCP access page shows the endpoint and exposed modules in read-only mode and explains that changes require Manage settings. The member can expand groups but cannot save changes.",
    "permission": true
  },
  {
    "key": "mcp-server.connect-dialog",
    "title": "A member with Use MCP opens the connection guide without settings access",
    "expected": "The account menu opens Use in MCP client even though System settings has no MCP entry. The guide shows the endpoint, API key instructions that name Use MCP, client configurations, and a generic prompt that uses a key placeholder.",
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
