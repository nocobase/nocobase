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
  VersionEditorQuery,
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
          'Needs `approvalFlows.flows/view`. Returns people, missing assignments and all sorted filePaths. Use namesOnly=true to omit file contents or paths to select files.',
        responses: {
          200: dataResponse(VersionDetailSchema),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', VersionParams),
      apiValidator('query', VersionEditorQuery),
      async (c) => {
        const { key, versionNo } = c.req.valid('param');
        const { namesOnly, paths } = c.req.valid('query');
        return c.json({
          data: await management().versionDetail(
            key,
            versionNo,
            namesOnly === 'true'
              ? []
              : paths?.split(',').map((path) => path.trim()),
          ),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetVersion;
