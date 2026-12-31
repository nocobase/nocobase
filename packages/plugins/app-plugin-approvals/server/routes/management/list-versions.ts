import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { z } from 'zod';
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
  VersionSchema,
  KeyParams,
  PageMeta,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListVersions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/versions',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListVersions'),
        summary: 'List an approval’s versions',
        description:
          'Needs `approvalFlows.flows/view`. Newest first, with the running and returned documents locked to each.',
        responses: {
          200: listResponse(
            VersionSchema,
            PageMeta.and(
              z.object({
                enabled: z.boolean().meta({
                  description: 'Whether this approval accepts submissions.',
                }),
              }),
            ),
          ),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator('query', PageQuery),
      async (c) => {
        const query = c.req.valid('query');
        return c.json(
          await management().versions(
            c.req.valid('param').key,
            query.page,
            query.pageSize,
          ),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListVersions;
