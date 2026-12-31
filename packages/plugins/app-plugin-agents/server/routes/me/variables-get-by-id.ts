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
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, VariableSchema } = adminRoutes;

/** GET /api/me/agents/variables/:scopeKind/:scopeId. */
const agentsPersonalListVariables: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    const router = new Hono().onError(errorHandler);
    router.get(
      '/me/agents/variables/:scopeKind/:scopeId',
      agentsGuards(container).personal,
      ownScope(false),
      describeRoute({
        tags,
        summary: "Personal: List a scope's variables",
        operationId: 'agentsPersonalListVariables',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Agent and global scopes are excluded.',
        responses: {
          200: listResponse(VariableSchema.clone()),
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

export default agentsPersonalListVariables;
