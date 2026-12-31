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
  KeyParams,
  approvalRouter,
  approvalRouteMiddleware,
  managementPrecondition as precondition,
  managementNotFound as notFound,
  flowTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsDeleteFlow: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const router = approvalRouter();
    router.delete(
      '/approvalFlows/:key',
      audited('deleteFlow', flowTarget),
      auth,
      authz,
      requires('approvalFlows.flows/delete', 'approvalFlows.flows/view'),
      describeRoute({
        tags,
        ...operation('approvalFlowsDeleteFlow'),
        summary: 'Delete an approval',
        description:
          'Needs `approvalFlows.flows/delete`. Only an approval no document was submitted on, with its versions and settings; disable one that has documents instead.',
        responses: {
          204: emptyResponse('Deleted.'),
          ...apiErrorResponses,
          ...notFound,
          ...precondition('The approval has documents (`HAS_DOCUMENTS`).'),
        },
      }),
      apiValidator('param', KeyParams),
      async (c) => {
        await management().remove(c.req.valid('param').key);
        return c.body(null, 204);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsDeleteFlow;
