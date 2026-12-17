/** HTTP contracts of the MCP Server's routes: `/api/mcp` and its settings under `/api/agents/mcp`. */
import type { Auth, AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { AppConfigAccessor } from '@nocobase/app-server/config';
import { apiNotFoundHandler } from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';
import { z } from 'zod';

import type {
  McpActionSummary,
  McpInfo,
  McpModuleView,
  McpSettingsChange,
  McpSettingsView,
} from '../../shared/mcp.js';
import { isModuleOpen } from '../mcp/catalog.js';
import { MCP_CONFIG_PATHS } from '../mcp/config.js';
import type { McpCall, McpService } from '../mcp/service.js';
import { agentsApiError } from '../kernel/http.js';
import type { SettingsAction } from '../../shared/access.js';
import type { AdminEnv } from './admin.js';

export { tags } from './openapi.js';

const ModuleIdSchema: z.ZodType<string> = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,63}$/u)
  .meta({
    description:
      'A module id: the first word of its CLI commands, such as `support-tickets`.',
  });

export const McpActionSummarySchema: z.ZodType<McpActionSummary> = z
  .object({
    actionId: z
      .string()
      .meta({ description: 'The command id, such as `issue:comment:add`.' }),
    summary: z.string(),
    description: z.string().optional(),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
    readOnly: z
      .boolean()
      .meta({ description: 'Only reads; offered in read-only mode.' }),
    destructive: z
      .boolean()
      .meta({ description: 'Removes or resets something.' }),
  })
  .meta({ ref: 'AgentsMcpActionSummary' });

export const McpModuleViewSchema: z.ZodType<McpModuleView> = z
  .object({
    module: z.string(),
    name: z.string(),
    description: z.string(),
    category: z.enum(['business', 'system']),
    open: z
      .boolean()
      .meta({ description: 'Whether the current settings expose the module.' }),
    actions: z.array(McpActionSummarySchema),
  })
  .meta({ ref: 'AgentsMcpModule' });

export const McpSettingsSchema: z.ZodType<McpSettingsView> = z
  .object({
    enabled: z.boolean(),
    readOnly: z.boolean(),
    excludedModules: z.array(z.string()),
    endpoint: z.string().meta({
      description:
        'The MCP endpoint path, the base path included, such as `/main/api/mcp`.',
    }),
    revision: z.string().meta({
      description:
        'The configuration store revision to send back with a change.',
    }),
    storeEnabled: z.boolean().meta({
      description:
        'Whether the configuration store is on, so settings can change here.',
    }),
    canManage: z.boolean(),
    modules: z.array(McpModuleViewSchema),
  })
  .meta({ ref: 'AgentsMcpSettings' });

export const McpSettingsInput: z.ZodType<McpSettingsChange> = z.strictObject({
  revision: z.string().optional().meta({
    description:
      'From `GET /api/agents/mcp/settings`; the change fails when someone changed the configuration since.',
  }),
  enabled: z.boolean().optional(),
  readOnly: z.boolean().optional(),
  excludedModules: z
    .array(ModuleIdSchema)
    .max(500)
    .optional()
    .meta({ description: 'Modules switched off, business and system alike.' }),
});

/** `PATCH /api/agents/mcp/settings`: the settings after the change, and when it takes effect. */
export interface McpSettingsUpdate {
  readonly settings: McpSettingsView;
  readonly takesEffect: string;
  readonly hint?: string;
}

export const McpSettingsUpdateSchema: z.ZodType<McpSettingsUpdate> = z
  .object({
    settings: McpSettingsSchema,
    takesEffect: z.string(),
    hint: z.string().optional(),
  })
  .meta({ ref: 'AgentsMcpSettingsUpdate' });

export const McpInfoSchema: z.ZodType<McpInfo> = z
  .object({
    appName: z.string(),
    enabled: z.boolean(),
    readOnly: z.boolean(),
    endpoint: z.string(),
    canUse: z
      .boolean()
      .meta({ description: 'Whether the caller holds `agents.mcp` use.' }),
    canManage: z.boolean().meta({
      description: 'Whether the caller may switch the MCP Server on here.',
    }),
  })
  .meta({ ref: 'AgentsMcpInfo' });

/** The configuration the settings routes read and write. */
export type McpConfigAccess = AppConfigAccessor &
  Required<Pick<AppConfigAccessor, 'revisions' | 'status' | 'update'>>;

/** The MCP endpoint path below the origin, the application's base path included. */
export const mcpEndpointOf = (basePath: string): string =>
  `${basePath.replace(/\/+$/u, '')}/api/mcp`;

/** What the settings page shows: the settings, and every module and action any person could be offered. */
export async function mcpSettingsView(
  mcp: McpService,
  config: McpConfigAccess,
  basePath: string,
  canManage: boolean,
): Promise<McpSettingsView> {
  const settings = mcp.settings();
  const catalog = await mcp.catalog();
  const byModule = new Map<
    string,
    McpSettingsView['modules'][number]['actions'][number][]
  >();
  for (const action of catalog.actions.values()) {
    const list = byModule.get(action.module) ?? [];
    list.push({
      actionId: action.actionId,
      summary: action.summary,
      ...(action.description ? { description: action.description } : {}),
      method: action.method,
      readOnly: action.readOnly,
      destructive: action.destructive,
    });
    byModule.set(action.module, list);
  }
  const storeEnabled = config.status().store.name !== 'none';
  return {
    ...settings,
    endpoint: mcpEndpointOf(basePath),
    revision: config.revisions().store,
    storeEnabled,
    canManage: canManage && storeEnabled,
    modules: [...catalog.modules.values()].map((module) => ({
      ...module,
      open: isModuleOpen(settings, module.module),
      actions: (byModule.get(module.module) ?? []).sort((a, b) =>
        a.actionId.localeCompare(b.actionId),
      ),
    })),
  };
}

/** One stored setting, as `config.update()` takes it. */
export interface McpConfigChange {
  readonly op: 'set';
  readonly path: string;
  readonly value: boolean | string[];
}

/** The configuration changes a settings change makes: each field given is stored. */
export function mcpChangesOf(
  change: Omit<McpSettingsChange, 'revision'>,
): McpConfigChange[] {
  return (
    Object.keys(MCP_CONFIG_PATHS) as (keyof typeof MCP_CONFIG_PATHS)[]
  ).flatMap((field): McpConfigChange[] => {
    const value = change[field];
    if (value === undefined) return [];
    return [
      {
        op: 'set',
        path: MCP_CONFIG_PATHS[field],
        value:
          typeof value === 'boolean'
            ? value
            : [...new Set<string>(value)].sort(),
      },
    ];
  });
}

/** What the account menu shows the caller. */
export function mcpInfoOf(
  mcp: McpService,
  basePath: string,
  appName: string,
  canUse: boolean,
  canManage: boolean,
): McpInfo {
  const { enabled, readOnly } = mcp.settings();
  return {
    appName,
    enabled,
    readOnly,
    endpoint: mcpEndpointOf(basePath),
    canUse,
    canManage,
  };
}

/** `agents.mcp/use`, an action of the settings item beside its page's `read` and `manage` (`SETTINGS_EXTRA_ACTIONS`). */
export const MCP_USE: SettingsAction = 'use' as SettingsAction;

/**
 * Headers copied from the MCP request onto each action it invokes: the API key, the language and the origin. Never a
 * cookie: the MCP Server takes only API keys, so every action it invokes meets the checks a key meets.
 */
const FORWARDED = [
  'x-api-key',
  'origin',
  'referer',
  'sec-fetch-site',
  'accept-language',
  'user-agent',
  'x-forwarded-for',
  'x-real-ip',
] as const;

/** Answers `404 ROUTE_NOT_FOUND`, like a path that does not exist, while the MCP Server is disabled. */
export function mcpEnabled(mcp: McpService): MiddlewareHandler {
  return async (context, next) => {
    if (!mcp.settings().enabled) return apiNotFoundHandler(context);
    await next();
  };
}

/**
 * Admits only an API key: as `X-API-Key`, or as `Authorization: Bearer <key>`, which many MCP clients send. The request
 * loses its cookie and its `Authorization` header first, so a signed-in browser session is never the identity, and a
 * request without a key is answered `401`.
 */
export const apiKeyOnly: MiddlewareHandler = async (context, next) => {
  const bearer = context.req
    .header('authorization')
    ?.match(/^Bearer\s+(\S+)\s*$/iu)?.[1];
  const key = context.req.header('x-api-key') || bearer;
  if (!key)
    throw agentsApiError({
      status: 'UNAUTHENTICATED',
      reason: 'MCP_API_KEY_REQUIRED',
      message:
        'The MCP Server takes an API key, as X-API-Key or Authorization: Bearer.',
    });
  const headers = new Headers(context.req.raw.headers);
  headers.delete('cookie');
  headers.delete('authorization');
  headers.set('x-api-key', key);
  context.req.raw = new Request(context.req.raw, { headers });
  await next();
};

type McpEnv = AdminEnv & {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

/** After the person guard: refuses an issued credential (a run's token) and a caller without `agents.mcp` use. */
export const mcpUse: MiddlewareHandler<AdminEnv> = async (context, next) => {
  const plain = context as unknown as Context<McpEnv>;
  if (plain.get('auth')?.credential)
    throw agentsApiError({
      status: 'PERMISSION_DENIED',
      reason: 'MCP_CREDENTIAL_FORBIDDEN',
      message:
        'The MCP Server accepts a signed-in person or an API key, not an issued credential.',
    });
  if (!(await context.get('caller').can('agents.mcp', MCP_USE)))
    throw agentsApiError({
      status: 'PERMISSION_DENIED',
      reason: 'MCP_FORBIDDEN',
      message: 'This needs agents.mcp use permission.',
    });
  await next();
};

/** Who calls the MCP Server, and the headers its invocations carry; undefined while the CLI is not bound. */
export async function mcpCallOf(
  mcp: McpService,
  context: Context,
  authentication?: Pick<Auth, 'isScopedSession'>,
): Promise<McpCall | undefined> {
  const plain = context as unknown as Context<McpEnv>;
  const auth = plain.get('auth');
  if (!auth) return undefined;
  const keyScope = plain.get('authz')?.identity.keyScope;
  const caller = await mcp.callerOf({
    kind: 'user',
    userId: auth.user.id,
    displayName: auth.user.name || auth.user.email,
    ...(keyScope ? { keyScope } : {}),
  });
  if (!caller) return undefined;
  const headers: Record<string, string> = {};
  for (const name of FORWARDED) {
    const value = context.req.header(name);
    if (value) headers[name] = value;
  }
  return {
    caller,
    headers,
    origin: new URL(context.req.url).origin,
    // Every key carries a scope; one "same as me" narrows no action (`permissions: null`) and is not scoped.
    ...(keyScope?.permissions ? { scoped: true } : {}),
    ...((await authentication?.isScopedSession(auth, context.req.raw))
      ? { scopedSession: true }
      : {}),
    signal: context.req.raw.signal,
  };
}

/** The JSON-RPC answer to a GET or DELETE: the stateless transport opens no stream and keeps no session. */
export function mcpMethodNotAllowed(context: Context): Response {
  return context.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method not allowed: this MCP Server is stateless; send POST.',
      },
      id: null,
    },
    405,
    { allow: 'POST' },
  );
}
