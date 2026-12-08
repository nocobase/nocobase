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
  rosterRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = rosterRoutes.Agents;
const {
  AGENTS_VIEW_ACTION,
  domainRouter,
  personOrRunSecurity,
  tags,
  AvailableAgentSchema,
} = rosterRoutes;

type AdminEnv = rosterRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  return router.get(
    '/agents/available',
    guard,
    describeRoute({
      tags,
      summary: 'List the agents the caller may give work to',
      operationId: 'agentsListAvailableAgents',
      description:
        'The enabled agents the caller (for a run, the person who woke its agent) may give work to, one for each coding tool and model the runners report: what each is good at, whether a runner would take the caller’s work now, whether only personal runners have it, and how many of its runs have not finished. Agents no runner reported for 14 days are left out.',
      security: personOrRunSecurity,
      responses: {
        200: listResponse(AvailableAgentSchema),
        ...apiErrorResponses,
      },
      ...cliRoute({
        command: 'agent list',
        action: AGENTS_VIEW_ACTION,
        columns: ['id', 'name', 'online', 'busy', 'goodAt'],
        examples: ['agent list', 'agent list --json'],
      }),
    }),
    async (context) => {
      const data = await services.roster(
        services.tx.read(),
        context.get('caller').userId,
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/available. */
const agentsListAvailableAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
      ) as unknown as Hono,
  );
export default agentsListAvailableAgents;
