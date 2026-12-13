import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags } = adminRoutes;

/** DELETE /api/me/agents/variables/:scopeKind/:scopeId/:variableName. */
const agentsPersonalDeleteVariable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, variableParam, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).delete(
      '/me/agents/variables/:scopeKind/:scopeId/:variableName',
      agentsGuards(container).personal,
      ownScope(true),
      describeRoute({
        tags,
        summary: 'Personal: Delete a variable',
        operationId: 'agentsPersonalDeleteVariable',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Agent and global scopes are excluded.',
        responses: {
          204: emptyResponse(),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      variableParam,
      async (context) => {
        await services.variables.remove(
          context.get('target'),
          context.req.valid('param').variableName,
          context.get('caller').userId,
        );
        return context.body(null, 204);
      },
    );
  });

export default agentsPersonalDeleteVariable;
