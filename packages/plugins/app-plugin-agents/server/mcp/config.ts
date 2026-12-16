/**
 * The MCP Server's settings, kept in the agents configuration section (`agents.mcp`) so `config.yml` sets the
 * deployment baseline and System settings › AI › MCP Server stores changes through the configuration store, which
 * applies them at once on every instance.
 */

/** `agents.mcp` as written in configuration. */
export interface McpConfig {
  /** Whether `/api/mcp` answers at all; off by default, when it answers `404` like a path that does not exist. */
  readonly enabled?: boolean;
  /** Offer and run only the actions that read; off by default. */
  readonly readOnly?: boolean;
  /** Business modules switched off; every other business module is exposed, new ones included. */
  readonly excludedModules?: readonly string[];
  /** System modules switched on; every other system module stays closed. */
  readonly includedSystemModules?: readonly string[];
}

/** `agents.mcp` with its defaults filled in. */
export interface McpSettings {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly excludedModules: readonly string[];
  readonly includedSystemModules: readonly string[];
}

/** The configuration paths System settings › AI › MCP Server writes. */
export const MCP_CONFIG_PATHS: {
  readonly enabled: 'agents.mcp.enabled';
  readonly readOnly: 'agents.mcp.readOnly';
  readonly excludedModules: 'agents.mcp.excludedModules';
  readonly includedSystemModules: 'agents.mcp.includedSystemModules';
} = {
  enabled: 'agents.mcp.enabled',
  readOnly: 'agents.mcp.readOnly',
  excludedModules: 'agents.mcp.excludedModules',
  includedSystemModules: 'agents.mcp.includedSystemModules',
};

const MODULE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/u;

/** Whether `value` reads as a module id: kebab-case, as the first word of a CLI command. */
export function isModuleId(value: unknown): value is string {
  return typeof value === 'string' && MODULE_ID.test(value);
}

function moduleList(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(isModuleId))].sort();
}

/** The settings `config` describes; anything missing or malformed takes its default. */
export function mcpSettingsOf(config: McpConfig | undefined): McpSettings {
  return {
    enabled: config?.enabled === true,
    readOnly: config?.readOnly === true,
    excludedModules: moduleList(config?.excludedModules),
    includedSystemModules: moduleList(config?.includedSystemModules),
  };
}

/** Why `value` is not a valid `agents.mcp`, by path, for the configuration's validation. */
export function mcpConfigProblems(
  value: unknown,
): readonly { readonly path: string; readonly message: string }[] {
  if (value === undefined) return [];
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return [{ path: 'agents.mcp', message: 'Expected an object.' }];
  const config = value as Record<string, unknown>;
  const problems: { path: string; message: string }[] = [];
  for (const key of ['enabled', 'readOnly'] as const)
    if (config[key] !== undefined && typeof config[key] !== 'boolean')
      problems.push({
        path: MCP_CONFIG_PATHS[key],
        message: 'Expected true or false.',
      });
  for (const key of ['excludedModules', 'includedSystemModules'] as const) {
    const list = config[key];
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every(isModuleId))
      problems.push({
        path: MCP_CONFIG_PATHS[key],
        message: 'Expected a list of module ids such as `support-tickets`.',
      });
  }
  return problems;
}
