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
  InitiatorsQuery,
  KeyParams,
  PageMeta,
  UserRefSchema,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListInitiators: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/initiators',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListInitiators'),
        summary: 'List who can start an approval',
        description:
          'Needs `approvalFlows.flows/view`. Returns active users who may start the selected version under its configured audience.',
        responses: {
          200: listResponse(UserRefSchema, PageMeta),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator('query', InitiatorsQuery),
      async (c) => {
        const query = c.req.valid('query');
        return c.json(
          await management().initiators(
            c.req.valid('param').key,
            query.from,
            query.page,
            query.pageSize,
          ),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListInitiators;
