import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  decodePageToken,
  encodePageToken,
  tags,
  AgentChangeSchema,
  AgentHistoryQuery,
  PageTokenMetaSchema,
  ChangePosition,
} = adminRoutes;

/** GET /api/agents/:agentId/history. */
const agentsListAgentHistory: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/:agentId/history',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List an agent's history",
        operationId: 'agentsListAgentHistory',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'agent history',
          args: ['agentId'],
          flags: {
            agentId: { name: 'agent' },
            afterRevision: { name: 'after' },
            pageSize: { name: 'limit' },
          },
          columns: ['revision', 'action', 'actorName', 'createdAt'],
        }),
        description:
          "The changes to the agent's configuration, newest first; `afterRevision` reads only those after a revision. A variable is named, never its value. Needs `agents.agents` read.",
        responses: {
          200: listResponse(AgentChangeSchema, PageTokenMetaSchema),
          404: noAgent,
          ...apiErrorResponses,
        },
      }),
      agentParam,
      apiValidator('query', AgentHistoryQuery),
      async (context) => {
        const { afterRevision, pageSize, pageToken } =
          context.req.valid('query');
        const rows = await services.agents.history(
          context.req.valid('param').agentId,
          {
            ...(afterRevision === undefined ? {} : { afterRevision }),
            limit: pageSize + 1,
            ...(pageToken === undefined
              ? {}
              : { cursor: decodePageToken(pageToken, ChangePosition) }),
          },
        );
        const data = rows.slice(0, pageSize);
        const last = data.at(-1);
        return context.json({
          data,
          meta:
            rows.length > pageSize && last
              ? {
                  nextPageToken: encodePageToken({
                    createdAt: last.createdAt,
                    revision: last.revision,
                    id: last.id,
                  }),
                }
              : {},
        });
      },
    );
  });

export default agentsListAgentHistory;
