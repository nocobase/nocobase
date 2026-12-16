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
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, AgentActionOptionSchema } = adminRoutes;

/** GET /api/agents/actions. */
const agentsListActions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/agents/actions',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List the business actions an agent may be given',
        operationId: 'agentsListActions',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'agent action list',
          columns: ['key', 'group', 'defaultOn', 'grantable', 'types'],
        }),
        description:
          'As the application offers them. Needs `agents.agents` read.',
        responses: {
          200: listResponse(AgentActionOptionSchema),
          ...apiErrorResponses,
        },
      }),
      (context) => {
        const data = services.actions.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListActions;
