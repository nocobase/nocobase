/** System settings › AI › MCP Server (`client/pages/mcp/`) and the account menu's "Use in MCP client" dialog. */
const mcpEnUS = {
  mcp: {
    title: 'MCP Server',
    description:
      "Expose this application's business APIs to external AI clients over the standard MCP protocol, bound by account authentication, role permissions and row-level rules.",
    status: { enabled: 'Enabled', disabled: 'Disabled', readOnly: 'Read-only' },
    readOnlyAccess:
      'You can view the MCP Server settings (agents.mcp/read) but not change them.',
    storeDisabled:
      'The configuration store is off, so these settings come from the deployment configuration and cannot be changed here.',
    loadFailed: 'Could not load the MCP Server settings',
    enable: {
      title: 'Enable MCP Server',
      description:
        'While off, the {{path}} endpoint answers 404. You can choose the modules below before turning it on.',
    },
    readOnly: {
      title: 'Read-only operations only',
      description:
        'Blocks every create, edit, delete and state-changing action; only queries and reads are exposed.',
    },
    endpoint: {
      title: 'MCP endpoint',
      description:
        'Connect with an API key (Authorization: Bearer <key> or X-API-Key). Members need the "Use MCP" (agents.mcp/use) permission.',
      copy: 'Copy endpoint',
      copied: 'Endpoint copied',
      guide: 'Setup guide',
    },
    metaTools: 'Built-in meta-tools:',
    excludedNote:
      'Actions marked humanOnly or cliRoute(false) are always left out.',
    modules: {
      title: 'Exposed modules',
      description:
        "Choose which modules are open, module by module. What an external client sees is still limited by the caller's role permissions and the API key's scope.",
      open: '{{open}} / {{total}} modules open',
      readOnlyBanner:
        'Read-only operations only is on: each module’s action count below leaves out write actions.',
      search: 'Search modules by name or id…',
      selectBusiness: 'Select all business',
      clearSystem: 'Clear system',
      business: 'Business modules',
      businessHint:
        'All open by default; uncheck to block (new business modules are open automatically).',
      system: 'System & administration modules',
      systemHint:
        'Closed by default; they reach the platform and its administration, so an administrator opens them explicitly.',
      groupOpen: '{{open}} / {{total}} open',
      blocked: 'Blocked',
      explicitlyEnabled: 'Explicitly enabled',
      actionCount: '{{count}} available actions',
      viewActions: 'View actions',
      hideActions: 'Hide actions',
      actionsPreview:
        'This module contains these actions (preview only: control is per module; narrow it further with a scoped API key):',
      noMatch: 'No module matches.',
      empty: 'No module offers actions yet.',
      read: 'READ',
      write: 'WRITE',
    },
    securityHint:
      'Security tip: to restrict one external client further (say, view tickets but not change them), issue it a least-privilege scoped API key under API keys.',
    unsaved: {
      badge: 'Unsaved',
      message: 'The MCP Server settings have unsaved changes',
      reset: 'Reset',
      save: 'Save',
      saved: 'Saved; the change applies at once.',
      conflict:
        'Someone else changed the configuration meanwhile. The latest settings are shown; make your change again.',
    },
    dialog: {
      menuLabel: 'Use in MCP client',
      title: 'Use {{appName}} in an MCP client',
      description:
        "Connect this application to an external AI client with your API key; it reaches only what your role permissions and the key's scope allow.",
      disabledTitle: 'MCP Server is not enabled',
      disabledDescription:
        'This application has not turned on its MCP Server yet. Once it is on, external clients connect through the standard Streamable HTTP endpoint.',
      later: 'Later',
      enableNow: 'Enable MCP Server now',
      enabled: 'MCP Server enabled',
      step1: 'MCP endpoint',
      readOnlyBadge: 'Read-only calls only',
      step2: 'Prepare an API key',
      step2Hint:
        'Create a dedicated scoped API key under Personal settings › API keys, with only the business scope it needs (avoid a full-access key).',
      manageKeys: 'Manage API keys',
      step3: 'Client configuration',
      copySnippet: 'Copy configuration',
      snippetCopied: 'Configuration copied',
      tools: 'Tools available after connecting:',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        claudeDesktop: 'Claude Desktop',
        generic: 'Generic HTTP',
      },
      snippets: {
        claudeCodeCli: '# Option 1: add it from the command line (recommended)',
        claudeCodeFile: '# Option 2: write it to the project .mcp.json',
        cursor:
          '// Write to .cursor/mcp.json (project) or ~/.cursor/mcp.json (global)',
        claudeDesktop:
          '// Add to the Claude Desktop configuration file claude_desktop_config.json',
        genericHeaders: 'Authentication headers (either one):',
        genericClients:
          'Works with Dify, n8n, MCP Inspector and any standard MCP Streamable HTTP client.',
      },
    },
  },
};

export default mcpEnUS;
