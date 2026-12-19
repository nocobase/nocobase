import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { z } from 'zod';
import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, VariableValueSchema } = adminRoutes;

/** POST /api/me/agents/variables/:scopeKind/:scopeId/reveal. */
const agentsPersonalRevealVariables: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).post(
      '/me/agents/variables/:scopeKind/:scopeId/reveal',
      agentsGuards(container).personal,
      ownScope(true),
      describeRoute({
        tags,
        summary: "Personal: Reveal a scope's variable values",
        operationId: 'agentsPersonalRevealVariables',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Agent and global scopes are excluded.',
        responses: {
          200: dataResponse(z.array(VariableValueSchema)),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      async (context) =>
        context.json({
          data: await services.variables.reveal(
            context.get('target'),
            context.get('caller').userId,
          ),
        }),
    );
  });

export default agentsPersonalRevealVariables;
