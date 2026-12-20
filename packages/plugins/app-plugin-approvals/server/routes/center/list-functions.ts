import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalFunctionsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  requireAction,
  tags,
  ApprovalFunctionSchema,
  TotalMeta,
  approvalRouteMiddleware,
  noStore,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListFunctions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/functions',
      auth,
      authz,
      noStore,
      async (c, next) => {
        await requireAction(c, 'approvalFlows.flows/view');
        await next();
      },
      describeRoute({
        tags,
        ...operation('approvalFlowsListFunctions'),
        summary: 'List registered approval functions',
        description:
          'Needs `approvalFlows.flows/view`. Returns the functions available to approval hooks.',
        responses: {
          200: listResponse(ApprovalFunctionSchema, TotalMeta),
          ...apiErrorResponses,
        },
      }),
      (c) => {
        const data = container.resolve(approvalFunctionsToken).list();
        return c.json({ data, meta: { total: data.length } });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListFunctions;
