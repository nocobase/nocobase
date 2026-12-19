import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  visibilityFilter,
  runForViewer,
  decodePageToken,
  encodePageToken,
  tags,
  PageTokenMetaSchema,
  RunSchema,
  RunListQuery,
  caller,
  RunPosition,
} = adminRoutes;

/** GET /api/me/agents/runs. */
const agentsPersonalListRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { machineViewer } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/me/agents/runs',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: List runs',
        operationId: 'agentsPersonalListRuns',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: listResponse(RunSchema.clone(), PageTokenMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RunListQuery.clone()),
      async (context) => {
        const who = caller(context);
        const query = context.req.valid('query');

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
            false,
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
  });

export default agentsPersonalListRuns;
