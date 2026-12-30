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
  MarkReadBody,
  TaskParams,
  taskActionResponses,
  precondition,
  approvalRouteMiddleware,
  jsonLimit,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsMarkReadTask: AppApiRouteContribution<AppPluginApplication> =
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
      '/approvalFlows/tasks/:taskId/markRead',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsMarkReadTask'),
        summary: 'Mark a copy as read or unread',
        description:
          'Only the recipient may set the read status of this copy, including after the run ends. Opening the document does not mark it.',
        responses: {
          ...taskActionResponses(app),
          ...precondition('The task is not a copy (`ACTION_NOT_ALLOWED`).'),
        },
      }),
      jsonLimit,
      apiValidator('param', TaskParams),
      apiValidator('json', MarkReadBody),
      async (c) => {
        const { taskId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await documents().act(
          taskId,
          'markRead',
          await viewerOf(c, app),
          body,
        );
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsMarkReadTask;
