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
  ReturnBody,
  TaskParams,
  taskActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  decided,
  assignee,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsReturnTask: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const toInput: (
      body: Record<string, unknown>,
    ) => Record<string, unknown> = (body: Record<string, unknown>) => ({
      ...decided(body),
      target: body['target'],
    });
    const router = approvalRouter();
    router.post(
      '/approvalFlows/tasks/:taskId/return',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsReturnTask'),
        summary: 'Return a task',
        description: `${assignee} \`target\` is \`applicant\` or one of \`myTasks[].returnTargets\`.`,
        responses: taskActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', TaskParams),
      apiValidator('json', ReturnBody),
      async (c) => {
        const { taskId } = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await documents().act(
          taskId,
          'return',
          await viewerOf(c, app),
          { requestId: body.requestId, ...toInput(body) },
        );
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsReturnTask;
