import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, PricesSchema } = adminRoutes;

/** GET /api/agents/prices. */
const agentsGetPrices: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/agents/prices',
      agentsGuards(container).personOrScopedKey,
      can('agents.prices', 'read'),
      describeRoute({
        tags,
        summary: 'Get the model prices',
        operationId: 'agentsGetPrices',
        ...cliRoute({ command: 'model price get' }),
        description:
          'The prices reports estimate costs from, the coding tools paid by subscription, and the models coding tools reported. Needs `agents.prices` read.',
        responses: { 200: dataResponse(PricesSchema), ...apiErrorResponses },
      }),
      async (context) => context.json({ data: await services.prices.list() }),
    );
  });

export default agentsGetPrices;
