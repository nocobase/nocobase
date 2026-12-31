import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, AgentNameSchema, caller } = adminRoutes;

/** GET /api/me/agents/agentNames. */
const agentsPersonalListAgentNames: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/agentNames',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: List the names of agents',
        operationId: 'agentsPersonalListAgentNames',
        // UI-only: the names runs show.
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: listResponse(AgentNameSchema.clone()),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const who = caller(context);
        const conn = services.tx.read();
        const ids = await conn.query
          .selectFrom('agRuns')
          .select('agentId')
          .distinct()
          .where((eb) =>
            eb.or([
              eb('actorUserId', '=', who.userId),
              eb('ownerUserId', '=', who.userId),
            ]),
          )
          .execute();
        const agents = ids.length
          ? await services.agents.directory(
              conn,
              ids.map((row) => String(row.agentId)),
            )
          : [];
        const data = [
          ...agents,
          // Named from usage, so offered only as the caller's usage report counts it.
          ...(await services.reporting.unrecordedChatAgents(
            { userId: who.userId, allRuns: false },
            new Set(agents.map((agent) => agent.id)),
          )),
        ];
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsPersonalListAgentNames;
