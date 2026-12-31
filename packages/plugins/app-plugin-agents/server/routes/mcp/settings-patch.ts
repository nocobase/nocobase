import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  agentsGuards,
  errorHandler,
  mcpRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { mcpServiceToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  McpSettingsInput,
  McpSettingsUpdateSchema,
  mcpChangesOf,
  mcpSettingsView,
  tags,
} = mcpRoutes;

/** PATCH /api/agents/mcp/settings. */
const agentsUpdateMcpSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const mcp = container.resolve(mcpServiceToken);
    const config = app.config as mcpRoutes.McpConfigAccess;

    return new Hono()
      .onError(async (error, context) => {
        const translated = await config.toApiError?.(error);
        return translated
          ? apiErrorHandler(translated, context)
          : errorHandler(error, context);
      })
      .patch(
        '/agents/mcp/settings',
        agentsGuards(container).settings('agents.mcp', 'manage'),
        describeRoute({
          security: personOrRunSecurity,
          tags,
          summary: 'Change the MCP Server settings',
          operationId: 'agentsUpdateMcpSettings',
          ...cliRoute({
            action: 'agents.mcp/manage',
            command: 'mcp settings update',
          }),
          description:
            'Stores the given fields and leaves the others as they are; the change applies at once on every instance. `excludedModules` lists the modules switched off, business and system alike; every other module is open. Needs `agents.mcp` manage.',
          responses: {
            200: dataResponse(McpSettingsUpdateSchema),
            400: apiErrorResponse(
              400,
              'A value is not valid (`CONFIG_INVALID`), a setting cannot be changed here (`CONFIG_PATH_NOT_WRITABLE`) or the application has no configuration store (`CONFIG_STORE_DISABLED`).',
            ),
            409: apiErrorResponse(
              409,
              'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
            ),
            ...apiErrorResponses,
          },
        }),
        // The configuration store records who changed what.
        describeAudit(false),
        apiValidator('json', McpSettingsInput),
        async (context) => {
          const { revision, ...change } = context.req.valid('json');
          const changes = mcpChangesOf(change);
          const { takesEffect, hint } =
            changes.length === 0
              ? { takesEffect: 'now' as const, hint: 'Nothing changed.' }
              : await config.update(changes, {
                  expectedRevision: revision ?? config.revisions().store,
                  actor: context.get('caller').userId,
                });
          return context.json({
            data: {
              settings: await mcpSettingsView(
                mcp,
                config,
                app.publicBasePath,
                true,
              ),
              takesEffect,
              ...(hint ? { hint } : {}),
            },
          });
        },
      );
  });

export default agentsUpdateMcpSettings;
