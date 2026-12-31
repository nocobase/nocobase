import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  centerSchemas,
  tags,
  viewerOf,
  DisplayLocaleQuery,
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListTaskGroups: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const { TaskGroupsSchema } = centerSchemas(app);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/tasks/groups',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsListTaskGroups'),
        summary: 'List the approvals of my task boxes',
        description: `${PARTICIPANTS} The todo center's navigation: for \`pending\`, \`done\`, \`cc\` and \`mine\` (documents I started, drafts included), the approvals they hold, with their active items and those that need me first. Finished items are not counted.`,
        responses: {
          200: dataResponse(TaskGroupsSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', DisplayLocaleQuery),
      async (c) => {
        const { locale } = c.req.valid('query');
        return c.json({
          data: await views().taskGroups(await viewerOf(c, app, locale)),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListTaskGroups;
