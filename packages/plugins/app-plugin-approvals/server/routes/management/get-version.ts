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
  VersionDetailSchema,
  VersionParams,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsGetVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/versions/:versionNo',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsGetVersion'),
        summary: 'Read an approval version',
        description:
          'Needs `approvalFlows.flows/view`. Its files, its people and the required people it still misses.',
        responses: {
          200: dataResponse(VersionDetailSchema),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', VersionParams),
      async (c) => {
        const { key, versionNo } = c.req.valid('param');
        return c.json({
          data: await management().versionDetail(key, versionNo),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetVersion;
