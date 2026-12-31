import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { Hono } from 'hono';
import {
  apiErrorResponses,
  describeRoute,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import {
  tags,
  RoleOptionSchema,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListRoles: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/roles',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListRoles'),
        summary: 'List the roles flows can name',
        description:
          'Needs `approvalFlows.flows/view`. Lists the roles initiators and assignees can name, with their titles, so a flow can show each role by its title.',
        responses: {
          200: dataResponse(z.array(RoleOptionSchema)),
          ...apiErrorResponses,
        },
      }),
      async (c) => c.json({ data: await management().roles() }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListRoles;
