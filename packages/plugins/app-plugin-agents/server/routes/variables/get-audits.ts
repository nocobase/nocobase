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
  PageTokenMetaSchema,
  VariableAuditSchema,
  AuditListQuery,
  AuditPosition,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

type ScopedEnv = adminRoutes.ScopedEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { scopeOf, scopeParam, scopeAccess, noScope } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return (router as unknown as Hono<ScopedEnv>).get(
    '/agents/variables/:scopeKind/:scopeId/audits',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: "List a scope's variable audit",
      operationId: 'agentsListVariableAudits',
      ...cliRoute({
        command: 'variable audit list',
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
          pageSize: { name: 'limit' },
        },
        columns: ['at', 'action', 'names', 'userName', 'runId'],
      }),
      description: `Who set, deleted, revealed or received the scope's variables, newest first. Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        200: listResponse(VariableAuditSchema, PageTokenMetaSchema),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    apiValidator('query', AuditListQuery),
    async (context) => {
      const { pageSize, pageToken } = context.req.valid('query');
      const rows = await services.variables.audits(
        context.get('target'),
        pageSize + 1,
        pageToken === undefined
          ? undefined
          : decodePageToken(pageToken, AuditPosition),
      );
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken({ at: last.at, id: last.id }) }
            : {},
      });
    },
  ) as unknown as Hono<AdminEnv>;
}
/** GET /api/agents/variables/:scopeKind/:scopeId/audits. */
const agentsListVariableAudits: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListVariableAudits;
