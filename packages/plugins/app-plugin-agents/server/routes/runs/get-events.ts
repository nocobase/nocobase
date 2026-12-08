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
  decodePageToken,
  domainRouter,
  encodePageToken,
  tags,
  RunEventItemSchema,
  SeqPageMetaSchema,
  RunEventsQuery,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runParam, noRun, runVisibility, runAccess } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.get(
    '/agents/runs/:runId/events',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: "List a run's events",
      operationId: 'agentsListRunEvents',
      ...cliRoute({
        command: 'run events',
        args: ['runId'],
        flags: { runId: { name: 'run' }, pageSize: { name: 'limit' } },
        columns: ['seq', 'at', 'type', 'tool'],
      }),
      description: `The run's transcript as JSON pages, in order: a page holds the events after \`after\` (a \`seq\`), up to \`pageSize\`. Repeat \`type\` to filter raw event types before paging; omit it for all events. Keep the same types while paging. Not a stream: to follow a run, ask again with \`after\` set to \`meta.lastSeq\`, when the run's realtime topic announces a change. ${runVisibility}`,
      responses: {
        200: listResponse(RunEventItemSchema, SeqPageMetaSchema),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    apiValidator('query', RunEventsQuery),
    async (context) => {
      const { after, pageSize, pageToken, type } = context.req.valid('query');
      const from =
        pageToken === undefined
          ? (after ?? 0)
          : decodePageToken(pageToken, z.number().int().min(0));
      const page = await services.runs.events(
        context.req.valid('param').runId,
        from,
        pageSize,
        type,
      );
      return context.json({
        data: page.events,
        meta: {
          lastSeq: page.lastSeq,
          ...(page.events.length === pageSize
            ? { nextPageToken: encodePageToken(page.lastSeq) }
            : {}),
        },
      });
    },
  );
}
/** GET /api/agents/runs/:runId/events. */
const agentsListRunEvents: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListRunEvents;
