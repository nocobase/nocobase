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
const { tags, UserRefSchema } = adminRoutes;

/** GET /api/agents/users. */
const agentsListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/agents/users',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'read'),
      describeRoute({
        tags,
        summary: 'List the people agents can be given to',
        operationId: 'agentsListUsers',
        // UI-only: the people picker.
        ...cliRoute(false),
        description:
          'Every active person in the directory, for pickers. Needs `agents.agents` read.',
        responses: { 200: listResponse(UserRefSchema), ...apiErrorResponses },
      }),
      async (context) => {
        const data = await services.people.list(services.tx.read());
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListUsers;
