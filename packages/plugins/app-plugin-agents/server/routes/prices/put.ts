import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
import type { Hono, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { ModelPricesSchema, domainRouter, tags, PricesSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.put(
    '/agents/prices',
    scoped,
    can('agents.prices', 'manage'),
    describeRoute({
      tags,
      summary: 'Replace the model prices',
      operationId: 'agentsReplacePrices',
      ...cliRoute({
        command: 'model price set',
        bodyFile: 'file',
        confirm: 'Replace the whole price table and the subscriptions?',
        examples: ['model price set --file prices.json'],
      }),
      description:
        'Replaces the whole price table and the subscriptions; a model may appear once per source. Needs `agents.prices` manage.',
      responses: {
        200: dataResponse(PricesSchema),
        400: apiErrorResponse(
          400,
          'A model is priced twice for one source (`INVALID_ARGUMENT`).',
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
}
/** PUT /api/agents/prices. */
const agentsReplacePrices: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        () =>
          container.has(skillPolicyToken)
            ? container.resolve(skillPolicyToken)
            : undefined,
        () =>
          container.has(usagePolicyToken)
            ? container.resolve(usagePolicyToken)
            : undefined,
      ) as unknown as Hono,
  );
export default agentsReplacePrices;
