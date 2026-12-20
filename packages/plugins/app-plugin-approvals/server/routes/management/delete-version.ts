import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';

import { Hono } from 'hono';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  audited,
  tags,
  VersionParams,
  approvalRouter,
  approvalRouteMiddleware,
  managementPrecondition as precondition,
  managementNotFound as notFound,
  versionTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsDeleteVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const router = approvalRouter();
    router.delete(
      '/approvalFlows/:key/versions/:versionNo',
      audited('deleteVersion', versionTarget),
      auth,
      authz,
      requires('approvalFlows.flows/delete', 'approvalFlows.flows/view'),
      describeRoute({
        tags,
        ...operation('approvalFlowsDeleteVersion'),
        summary: 'Delete an unreferenced approval version',
        responses: {
          204: emptyResponse('Deleted.'),
          ...apiErrorResponses,
          ...notFound,
          ...precondition(
            'The version is current (VERSION_IS_CURRENT) or referenced by a document or run.',
          ),
        },
      }),
      apiValidator('param', VersionParams),
      async (c) => {
        const { key, versionNo } = c.req.valid('param');
        await management().deleteVersion(key, versionNo);
        return c.body(null, 204);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsDeleteVersion;
