import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { agentViews, tags, AgentViewSchema, caller } = adminRoutes;

/** GET /api/settings/agents/:agentId. */
const agentsGetAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/settings/agents/:agentId',
      agentsGuards(container).settings('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get an agent',
        operationId: 'agentsGetAgent',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'agent get',
          args: ['agentId'],
          flags: { agentId: { name: 'agent' } },
        }),
        description:
          'Requires agents.agents read. An agent as the Agent page shows it. An application’s own agent, such as a project manager, is answered too.',
        responses: {
          200: dataResponse(AgentViewSchema),
          404: noAgent,
          ...apiErrorResponses,
        },
      }),
      agentParam,
      async (context) => {
        const who = caller(context);
        const agent = await services.agents.get(
          context.req.valid('param').agentId,
        );
        const [data] = await agentViews(services.tx.read(), [agent], {
          availability: services.availability,
          suggestion: services.agents.suggestion,
          userId: who.userId,
          canEdit: await who.can('agents.agents', 'manage'),
          now: services.clock.now(),
          actionsOf: services.agentActions,
          modelServices: services.models.enabled
            ? await services.models.services.list()
            : [],
        });
        return context.json({ data });
      },
    );
  });

export default agentsGetAgent;
