import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { ModelPricesSchema, tags, PricesSchema } = adminRoutes;

/** PUT /api/agents/prices. */
const agentsReplacePrices: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).put(
      '/agents/prices',
      agentsGuards(container).personOrScopedKey,
      can('agents.prices', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Replace the model prices',
        operationId: 'agentsReplacePrices',
        ...cliRoute({
          action: 'agents.prices/manage',
          command: 'model price set',
          bodyFile: 'file',
          confirm: 'Replace the whole price table and the subscriptions?',
          examples: ['model price set --file prices.json'],
        }),
        description:
          'Replaces the whole price table and the subscriptions; a model may appear once per source. With `revision` (from `GET /api/agents/prices`), only while nobody changed the table since. Needs `agents.prices` manage.',
        responses: {
          200: dataResponse(PricesSchema),
          400: apiErrorResponse(
            400,
            'A model is priced twice for one source (`INVALID_ARGUMENT`).',
          ),
          409: apiErrorResponse(
            409,
            'Someone changed the prices since `revision` (`REVISION_CONFLICT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ModelPricesSchema),
      async (context) =>
        context.json({
          data: await services.prices.replace(context.req.valid('json')),
        }),
    );
  });

export default agentsReplacePrices;
