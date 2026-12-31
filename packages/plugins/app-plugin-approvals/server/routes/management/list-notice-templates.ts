import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { Hono } from 'hono';
import {
  apiErrorResponses,
  describeRoute,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  tags,
  NoticeTemplatesSchema,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListNoticeTemplates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/noticeTemplates',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListNoticeTemplates'),
        summary: 'List the application notification templates',
        description:
          'Needs `approvalFlows.flows/view`. Lists the title and body templates the application sets for the built-in approval notifications, by event, channel type and locale, so a version shows the text its notifications are sent with.',
        responses: {
          200: dataResponse(NoticeTemplatesSchema),
          ...apiErrorResponses,
        },
      }),
      async (c) => c.json({ data: await management().noticeTemplates() }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListNoticeTemplates;
