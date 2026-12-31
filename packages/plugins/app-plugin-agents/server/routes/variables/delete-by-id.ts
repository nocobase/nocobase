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
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags } = adminRoutes;

/** DELETE /api/settings/agents/variables/:scopeKind/:scopeId/:variableName. */
const agentsDeleteVariable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, variableParam, scopeAccess, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).delete(
      '/settings/agents/variables/:scopeKind/:scopeId/:variableName',
      agentsGuards(container).settings('agents.agents', 'manage'),
      scopeOf(true, true),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Delete a variable',
        operationId: 'agentsDeleteVariable',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'variable delete',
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
            variableName: { name: 'name' },
          },
          confirm: 'Delete this variable?',
        }),
        description: `Needs the right to change the scope. ${scopeAccess}`,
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

export default agentsDeleteVariable;
