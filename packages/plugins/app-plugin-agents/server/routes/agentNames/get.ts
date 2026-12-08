import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = adminRoutes.Agents;
const { domainRouter, tags, AgentNameSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  return router.get(
    '/agents/agentNames',
    guard,
    describeRoute({
      tags,
      summary: 'List the names of agents',
      operationId: 'agentsListAgentNames',
      // UI-only: the names runs show.
      ...cliRoute(false),
      description:
        'Every agent there has been, removed ones and the application’s own included, by id and name: what the runs that name them show.',
      responses: {
        200: listResponse(AgentNameSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const data = await services.agents.directory(services.tx.read());
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/agentNames. */
const agentsListAgentNames: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListAgentNames;
