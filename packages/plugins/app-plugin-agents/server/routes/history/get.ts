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
  decodePageToken,
  domainRouter,
  encodePageToken,
  tags,
  AgentChangeSchema,
  AgentHistoryQuery,
  PageTokenMetaSchema,
  ChangePosition,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/:agentId/history',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: "List an agent's history",
      operationId: 'agentsListAgentHistory',
      ...cliRoute({
        command: 'agent history',
        args: ['agentId'],
        flags: {
          agentId: { name: 'agent' },
          afterRevision: { name: 'after' },
          pageSize: { name: 'limit' },
        },
        columns: ['revision', 'action', 'actorName', 'createdAt'],
      }),
      description:
        "The changes to the agent's configuration, newest first; `afterRevision` reads only those after a revision. A variable is named, never its value. Needs `agents.agents` read.",
      responses: {
        200: listResponse(AgentChangeSchema, PageTokenMetaSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('query', AgentHistoryQuery),
    async (context) => {
      const { afterRevision, pageSize, pageToken } = context.req.valid('query');
      const rows = await services.agents.history(
        context.req.valid('param').agentId,
        {
          ...(afterRevision === undefined ? {} : { afterRevision }),
          limit: pageSize + 1,
          ...(pageToken === undefined
            ? {}
            : { cursor: decodePageToken(pageToken, ChangePosition) }),
        },
      );
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  revision: last.revision,
                  id: last.id,
                }),
              }
            : {},
      });
    },
  );
}
/** GET /api/agents/:agentId/history. */
const agentsListAgentHistory: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListAgentHistory;
