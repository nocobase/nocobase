/**
 * The application's MCP Server: settings (`config.ts`), the actions it can offer (`catalog.ts`, `schema.ts`) and the
 * three meta-tools that serve them (`service.ts`). The routes are `server/routes/mcp/`.
 */
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { McpService } from './service.js';

export type { McpConfig, McpSettings } from './config.js';
export {
  MCP_CONFIG_PATHS,
  isModuleId,
  mcpConfigProblems,
  mcpSettingsOf,
} from './config.js';
export type {
  McpAction,
  McpCatalog,
  McpModule,
  ModuleCategory,
} from './catalog.js';
export {
  SYSTEM_MODULES,
  buildCatalog,
  isActionOpen,
  isDestructiveCommand,
  isMcpEligible,
  isModuleOpen,
  isReadOnlyCommand,
  moduleCategoryOf,
} from './catalog.js';
export type { McpCall, McpService, McpServiceOptions } from './service.js';
export {
  MAX_LISTED_ACTIONS,
  MAX_RESPONSE_CHARS,
  MCP_SERVER_NAME,
  MCP_TOOLS,
  createMcpService,
} from './service.js';
export { MAX_PAGE_SIZE, actionInputOf, cleanSchema } from './schema.js';

/** The application's MCP Server, bound by `AgentsProvider`. */
export const mcpServiceToken: ServiceToken<McpService> =
  createServiceToken<McpService>('@nocobase/app-plugin-agents/mcp');
