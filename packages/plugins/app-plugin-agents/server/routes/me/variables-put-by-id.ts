import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, VariableSchema, VariableValueInput } = adminRoutes;

/** PUT /api/me/agents/variables/:scopeKind/:scopeId/:variableName. */
const agentsPersonalSetVariable: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, variableParam, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).put(
      '/me/agents/variables/:scopeKind/:scopeId/:variableName',
      agentsGuards(container).personal,
      ownScope(true),
      describeRoute({
        tags,
        summary: 'Personal: Set a variable',
        operationId: 'agentsPersonalSetVariable',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Agent and global scopes are excluded.',
        responses: {
          200: dataResponse(VariableSchema.clone().nullable()),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      variableParam,
      apiValidator('json', VariableValueInput.clone()),
      async (context) => {
        const target = context.get('target');
        const { variableName } = context.req.valid('param');
        const body = context.req.valid('json');
        await services.variables.set(
          target,
          variableName,
          body.value,
          context.get('caller').userId,
          {
            ...(body.teamRunnersOnly === undefined
              ? {}
              : { teamRunnersOnly: body.teamRunnersOnly }),
            ...(body.fromRunner === undefined
              ? {}
              : { fromRunner: body.fromRunner }),
          },
        );
        const variable = (await services.variables.list(target)).find(
          (item) => item.name === variableName,
        );
        return context.json({ data: variable ?? null });
      },
    );
  });

export default agentsPersonalSetVariable;
