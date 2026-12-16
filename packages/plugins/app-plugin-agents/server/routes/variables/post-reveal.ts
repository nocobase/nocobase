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

/** POST /api/settings/agents/variables/:scopeKind/:scopeId/reveal. */
const agentsRevealVariables: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, scopeParam, scopeAccess, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/settings/agents/variables/:scopeKind/:scopeId/reveal',
      agentsGuards(container).settings('agents.agents', 'manage'),
      scopeOf(true, true),
      describeRoute({
        tags,
        summary: "Reveal a scope's variable values",
        operationId: 'agentsRevealVariables',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'variable reveal',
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
          confirm:
            'Show every value of this scope? The reveal is recorded in its audit.',
        }),
        description: `Every value of the scope, recorded in its audit as revealed by the caller. Needs the right to change the scope. ${scopeAccess}`,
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

export default agentsRevealVariables;
