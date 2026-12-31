import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { Hono } from 'hono';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  tags,
  PageQuery,
  DeliverySchema,
  KeyParams,
  PageMeta,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListDeliveries: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/deliveries',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListDeliveries'),
        summary: 'List an approval’s deliveries',
        description:
          'Needs `approvalFlows.flows/view`. Newest first, including skipped imports and deleted candidates.',
        responses: {
          200: listResponse(DeliverySchema, PageMeta),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator('query', PageQuery),
      async (c) => {
        const query = c.req.valid('query');
        return c.json(
          await management().deliveries(
            c.req.valid('param').key,
            query.page,
            query.pageSize,
          ),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListDeliveries;
