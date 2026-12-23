---
function: External CLI access and runtime branding
---

```json
[
  {
    "key": "cli-access.enable",
    "title": "An administrator turns on external CLI access from System settings › AI › CLI",
    "expected": "System settings shows CLI under the AI submenu and opens the CLI access page. While off by default, external CLI install scripts (without --runner), download token minting, person /api/cli/manifest requests, and direct CLI calls are rejected, and a CLI sign-in stays rejected when the request also carries an invalid run token, runner key, download token, or cookie, while hosted runners (--runner and run-token calls), online agents, browser sessions, untagged API keys, and MCP remain unaffected. After saving Enable external CLI access, the status shows Enabled and external CLI onboarding and commands work.",
    "permission": true
  },
  {
    "key": "cli-access.grant",
    "title": "An administrator grants external CLI usage separately from CLI settings access",
    "expected": "Use in external agents (agents.cli/use) stays under Business operations, while CLI access under System settings offers View settings (agents.cliAccess/read) and high-risk Manage settings (agents.cliAccess/manage) alongside settings.cli page entry. Neither permission implies the other.",
    "permission": true
  },
  {
    "key": "cli-access.brand",
    "title": "An administrator customizes the CLI command name and display name at runtime",
    "expected": "Changing the command name updates the environment variable prefix preview, built-in command chips, and expanded module commands live, rejects reserved or malformed names before saving, warns existing users to run `<old> update`, and persists without rebuilding the tarball. Running `<old> update` on a signed-in machine adds the new command even when the version is unchanged, keeps the sign-in and the old command working, and renames the installed Skill; a display name with quotes or `$` characters installs unchanged. Hosted runtimes installed with --runner keep the packaged command name. Leaving the display name empty inherits the application title. When the CLI is distributed via npm, the command name input is read-only.",
    "permission": true
  },
  {
    "key": "cli-access.read-only",
    "title": "An administrator turns on read-only operations only for external CLI clients",
    "expected": "External CLI manifest discovery omits write commands, direct CLI write calls are refused with 403 CLI_READ_ONLY, the onboarding dialog shows the read-only badge, and the settings page strikes through write commands and updates per-module available command counts.",
    "permission": true
  },
  {
    "key": "cli-access.modules",
    "title": "An administrator restricts external CLI modules and inspects per-module commands",
    "expected": "Business and system modules are listed in independent accordion groups with tri-state group checkboxes and module/command search. Expanding a module via View commands lists each command with the active command name, summary, and READ/WRITE tag. Unchecking a module hides its commands from external CLI discovery and blocks direct CLI invocation with 403 CLI_MODULE_CLOSED.",
    "permission": true
  },
  {
    "key": "cli-access.onboarding-dialog",
    "title": "A member opens Use <App> in Agent from the account menu or Setup guide",
    "expected": "When CLI access is disabled, non-managers do not see the menu item while managers with agents.cli/use see a disabled notice with an Enable CLI access now action. When enabled, the dialog shows Prompt for agent, Manual setup, and API key mode tabs (with a link to Personal settings › API keys) using the active CLI command name, display name, and environment prefix.",
    "permission": true
  },
  {
    "key": "cli-access.settings-read-only-access",
    "title": "A member with View settings reviews the CLI access configuration",
    "expected": "The CLI access page opens in read-only mode, explains that changes require Manage settings, disables all switches, inputs, and checkboxes, and still allows expanding groups and inspecting module commands.",
    "permission": true
  }
]
```
