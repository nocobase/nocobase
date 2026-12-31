import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  centerSchemas,
  tags,
  viewerOf,
  TaskPageMeta,
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListTasks: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const { TaskListQuery, TaskListItemSchema } = centerSchemas(app);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/tasks',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsListTasks'),
        summary: 'List my tasks',
        description: `${PARTICIPANTS} Use a personal session or personal API key. Agents and scoped keys cannot list tasks. \`box=pending\` my open tasks, added signers included; \`done\` what I handled; \`cc\` the copies sent to me. Newest first.`,
        responses: {
          200: listResponse(TaskListItemSchema, TaskPageMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', TaskListQuery),
      async (c) => {
        const query = c.req.valid('query');
        const page = await views().tasks(await viewerOf(c, app, query.locale), {
          box: query.box,
          pageSize: query.pageSize,
          ...(query.pageToken ? { pageToken: query.pageToken } : {}),
          ...(query.approvalKey ? { approvalKey: query.approvalKey } : {}),
          ...(query.q ? { q: query.q } : {}),
          ...(query.read !== undefined ? { read: query.read } : {}),
          ...(query.result ? { result: query.result } : {}),
          ...(query.status ? { status: query.status } : {}),
          ...(query.page ? { page: query.page } : {}),
        });
        return c.json(page);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListTasks;
