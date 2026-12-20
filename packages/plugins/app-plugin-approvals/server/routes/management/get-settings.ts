import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { Hono } from 'hono';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  tags,
  SettingsSchema,
  KeyParams,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsGetSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/settings',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsGetSettings'),
        summary: 'Read an approval’s settings',
        description:
          'Needs `approvalFlows.flows/view`. The enable switch of this environment, which no version carries.',
        responses: {
          200: dataResponse(SettingsSchema),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      async (c) =>
        c.json({ data: await management().settings(c.req.valid('param').key) }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetSettings;
