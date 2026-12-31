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
import { z } from 'zod';
import {
  tags,
  CollectionFieldSchema,
  KeyParams,
  approvalRouter,
  approvalRouteMiddleware,
  noStore,
  managementNotFound as notFound,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsListFields: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const VIEW = requires('approvalFlows.flows/view');
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/fields',
      auth,
      authz,
      noStore,
      VIEW,
      describeRoute({
        tags,
        ...operation('approvalFlowsListFields'),
        summary: 'List an approval’s form fields',
        description:
          'Needs `approvalFlows.flows/view`. The form fields defined by the selected version, for the title, the summary and field permissions.',
        responses: {
          200: listResponse(CollectionFieldSchema, z.object({})),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator(
        'query',
        z.object({ version: z.coerce.number().int().positive().optional() }),
      ),
      async (c) => {
        return c.json({
          data: await management().fields(
            c.req.valid('param').key,
            c.req.valid('query').version,
          ),
          meta: {},
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListFields;
