import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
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
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsCountTasks: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const { CountsSchema } = centerSchemas(app);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/tasks/counts',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsCountTasks'),
        summary: 'Count my open tasks',
        description: `${PARTICIPANTS} The header badges count pending tasks, my documents waiting for my changes, unread copies and any registered lists.`,
        responses: { 200: dataResponse(CountsSchema), ...apiErrorResponses },
      }),
      async (c) => c.json({ data: await views().counts(await viewerOf(c)) }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsCountTasks;
