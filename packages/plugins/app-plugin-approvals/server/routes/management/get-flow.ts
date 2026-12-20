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
  viewerOf,
  OverviewSchema,
  KeyParams,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsGetFlow: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/overview',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsGetFlow'),
        summary: 'Read an approval',
        description:
          'Needs `approvalFlows.flows/view`. The current version, other versions, editing mode, and running and returned documents.',
        responses: {
          200: dataResponse(OverviewSchema),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      async (c) => {
        const viewer = await viewerOf(c);
        return c.json({
          data: await management().overview(
            c.req.valid('param').key,
            viewer.locale,
          ),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetFlow;
