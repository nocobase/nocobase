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
  audited,
  tags,
  EnableBody,
  VersionParams,
  VersionSchema,
  approvalRouter,
  approvalRouteMiddleware,
  managementPrecondition as precondition,
  managementNotFound as notFound,
  actorOf,
  draftChanged,
  versionTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsEnableVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const PUBLISH = requires(
      'approvalFlows.flows/publish',
      'approvalFlows.flows/view',
    );
    const router = approvalRouter();
    router.post(
      '/approvalFlows/:key/versions/:versionNo/enable',
      audited('activate', versionTarget),
      auth,
      authz,
      PUBLISH,
      describeRoute({
        tags,
        ...operation('approvalFlowsEnableVersion'),
        summary: 'Enable an approval version',
        description:
          'Validate the reviewed version, make it current and optionally enable submissions in one transaction. Requires approvalFlows.flows/publish and approvalFlows.flows/view.',
        responses: {
          200: dataResponse(VersionSchema),
          ...apiErrorResponses,
          ...notFound,
          ...precondition(
            'The version has definition errors or lacks required people.',
          ),
          ...draftChanged,
        },
      }),
      apiValidator('param', VersionParams),
      apiValidator('json', EnableBody),
      async (c) => {
        const { key, versionNo } = c.req.valid('param');
        return c.json({
          data: await management().activate(
            await actorOf(c),
            key,
            versionNo,
            c.req.valid('json').revision,
            c.req.valid('json').enableFlow,
            c.req.valid('json').reviewedTest,
          ),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsEnableVersion;
