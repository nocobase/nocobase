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
const {
  visibilityFilter,
  runForViewer,
  decodePageToken,
  domainRouter,
  encodePageToken,
  tags,
  PageTokenMetaSchema,
  RunSchema,
  RunListQuery,
  caller,
  RunPosition,
} = adminRoutes;
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runVisibility, machineViewer } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/runs',
    guard,
    describeRoute({
      tags,
      summary: 'List runs',
      operationId: 'agentsListRuns',
      ...cliRoute({
        command: 'run list',
        flags: {
          subjectId: { name: 'subject' },
          agentId: { name: 'agent' },
          pageSize: { name: 'limit' },
        },
        columns: [
          'id',
          'agentId',
          'subject.kind',
          'subject.id',
          'status',
          'createdAt',
        ],
        examples: ['run list --status failed', 'run list --agent <agent>'],
      }),
      description: `Newest first, a page at a time. ${runVisibility}`,
      responses: {
        200: listResponse(RunSchema, PageTokenMetaSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RunListQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      const all = await who.can('agents.agents', 'read');
      const runs = await services.runs.list({
        ...(query.subjectKind ? { subjectKind: query.subjectKind } : {}),
        ...(query.subjectId ? { subjectId: query.subjectId } : {}),
        ...(query.agentId ? { agentId: query.agentId } : {}),
        ...(query.status ? { status: query.status } : {}),
        limit: query.pageSize + 1,
        ...(query.pageToken === undefined
          ? {}
          : { cursor: decodePageToken(query.pageToken, RunPosition) }),
        visibility: await visibilityFilter(
          services.tx.read(),
          services.subjects,
          who.userId,
          all,
        ),
      });
      const page = runs.slice(0, query.pageSize);
      const last = page.at(-1);
      const viewer = await machineViewer(context);
      return context.json({
        data: page.map((run) => runForViewer(run, viewer)),
        meta:
          runs.length > query.pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  id: last.id,
                }),
              }
            : {},
      });
    },
  );
}
/** GET /api/agents/runs. */
const agentsListRuns: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListRuns;
