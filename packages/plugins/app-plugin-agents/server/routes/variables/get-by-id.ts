import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, VariableSchema } = adminRoutes;

/** GET /api/settings/agents/variables/:scopeKind/:scopeId. */
const agentsListVariables: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, scopeParam, scopeAccess, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    const router = new Hono().onError(errorHandler);
    router.get(
      '/settings/agents/variables/:scopeKind/:scopeId',
      agentsGuards(container).settings('agents.agents', 'read'),
      scopeOf(true, false),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List a scope's variables",
        operationId: 'agentsListVariables',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'variable list',
          flags: {
            scopeKind: {
              name: 'kind',
              description:
                'The scope kind: `agent`, `workdir`, or one the application registers.',
            },
            scopeId: {
              name: 'scope',
              description:
                'The scope: an agent id, a working directory id, or the id the application gives.',
            },
          },
          columns: ['name', 'updatedByName', 'updatedAt'],
          examples: ['variable list agent <agent>'],
        }),
        description: `Names and who changed them, never values. ${scopeAccess}`,
        responses: {
          200: listResponse(VariableSchema),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      async (context) => {
        const data = await services.variables.list(context.get('target'));
        return context.json({ data, meta: { total: data.length } });
      },
    );
    return router;
  });

export default agentsListVariables;
