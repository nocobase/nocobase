import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import { z } from 'zod';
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
const {
  availableModelGroups,
  availableModelRows,
  domainRouter,
  tags,
  AvailableModelSchema,
  AvailableModelGroupSchema,
  AvailableModelsQuerySchema,
  PageMetaSchema,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/availableModels',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'List tools, or one tool’s models, to create an agent from',
      operationId: 'agentsListAvailableModels',
      ...cliRoute({
        command: 'agent model list',
        examples: ['agent model list', 'agent model list --tool codex'],
      }),
      description:
        'Without `tool`: one row per coding tool a runner has selected, with its model count and aggregated availability, for the enable drawer’s group headers. With `tool`: that tool’s models, a page at a time, whether or not an agent exists for each yet. The application’s recommended combinations create and enable themselves as soon as a runner reports them; create the rest with `POST /runnerAgents`. Needs `agents.agents` read.',
      responses: {
        200: listResponse(
          z.union([AvailableModelGroupSchema, AvailableModelSchema]),
          PageMetaSchema,
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', AvailableModelsQuerySchema),
    async (context) => {
      const query = context.req.valid('query');
      const conn = services.tx.read();
      const [runners, agents] = await Promise.all([
        services.runners.all(conn),
        services.agents.list(),
      ]);
      const options = {
        recommendedModels: services.agents.recommended(),
        suggestion: services.agents.suggestion,
      };
      if (query.tool === undefined) {
        const data = availableModelGroups(runners, agents, options, {
          q: query.q,
          status: query.status,
        });
        return context.json({
          data,
          meta: { total: data.length, page: 1, pageSize: data.length },
        });
      }
      const rows = availableModelRows(runners, agents, options, query.tool, {
        q: query.q,
        status: query.status,
      });
      const start = (query.page - 1) * query.pageSize;
      return context.json({
        data: rows.slice(start, start + query.pageSize),
        meta: {
          total: rows.length,
          page: query.page,
          pageSize: query.pageSize,
        },
      });
    },
  );
}
/** GET /api/agents/availableModels. */
const agentsListAvailableModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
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
export default agentsListAvailableModels;
