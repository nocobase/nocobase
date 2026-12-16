/** What the MCP Server's settings and info routes answer, shared by the server and the client. */

export type McpModuleCategory = 'business' | 'system';

export interface McpActionSummary {
  readonly actionId: string;
  readonly summary: string;
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly readOnly: boolean;
  readonly destructive: boolean;
}

export interface McpModuleView {
  readonly module: string;
  readonly name: string;
  readonly description: string;
  readonly category: McpModuleCategory;
  /** Whether the current settings expose it. */
  readonly open: boolean;
  readonly actions: readonly McpActionSummary[];
}

/** `GET /api/agents/mcp/settings`. */
export interface McpSettingsView {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly excludedModules: readonly string[];
  readonly includedSystemModules: readonly string[];
  /** The endpoint path with the base path, such as `/main/api/mcp`. */
  readonly endpoint: string;
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
  readonly modules: readonly McpModuleView[];
}

/** `PATCH /api/agents/mcp/settings`. */
export interface McpSettingsChange {
  readonly revision?: string;
  readonly enabled?: boolean;
  readonly readOnly?: boolean;
  readonly excludedModules?: readonly string[];
  readonly includedSystemModules?: readonly string[];
}

/** `GET /api/agents/mcp/info`: what the account menu's "Use in MCP client" shows. */
export interface McpInfo {
  /** The application's name, for the dialog's title. */
  readonly appName: string;
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly endpoint: string;
  readonly canUse: boolean;
  readonly canManage: boolean;
}

/** The three meta-tools the MCP Server offers. */
export const MCP_META_TOOLS = [
  'list_modules',
  'list_actions',
  'invoke_action',
] as const;
