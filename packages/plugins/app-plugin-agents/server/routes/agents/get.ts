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
const { domainRouter, tags, AgentViewSchema, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  return router.get(
    '/agents',
    guard,
    describeRoute({
      tags,
      summary: 'List agents',
      operationId: 'agentsListAgents',
      ...cliRoute({
        command: 'agent list-all',
        columns: ['id', 'name', 'status', 'unusable', 'busy', 'description'],
        examples: ['agent list-all', 'agent list-all --json'],
      }),
      description:
        'Every agent discovered from runners: one for each coding tool and model they report, with whether it is enabled, what it is good at, where it can run now (team and personal runners, the caller’s own among them), why it cannot take the caller’s work, and whether the caller may change it. Anyone signed in may read them; only a manager of agents (`agents.agents` manage) changes them.',
      responses: {
        200: listResponse(AgentViewSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const who = caller(context);
      const data = await services.views(services.tx.read(), who.userId, {
        canEdit: await who.can('agents.agents', 'manage'),
      });
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents. */
const agentsListAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListAgents;
