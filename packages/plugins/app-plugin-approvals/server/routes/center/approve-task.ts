import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalDocumentsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  DecideBody,
  TaskParams,
  taskActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  decided,
  assignee,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsApproveTask: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);

    const router = approvalRouter();
    router.post(
      '/approvalFlows/tasks/:taskId/approve',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsApproveTask'),
        summary: 'Approve a task',
        description: `${assignee} \`values\` are the current node’s writable fields.`,
        responses: taskActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', TaskParams),
      apiValidator('json', DecideBody),
      async (c) => {
        const { taskId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await documents().act(
          taskId,
          'approve',
          await viewerOf(c, app),
          { requestId: body.requestId, ...decided(body) },
        );
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsApproveTask;
