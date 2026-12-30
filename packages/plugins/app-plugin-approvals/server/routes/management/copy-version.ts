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
  holds,
  requireAction,
  VersionSchema,
  VersionParams,
  approvalRouter,
  approvalRouteMiddleware,
  managementNotFound as notFound,
  actorOf,
  versionTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsCopyVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const allowed = [
      'approvalFlows.flows/configure',
      'approvalFlows.flows/manage',
    ];
    const router = approvalRouter();
    router.post(
      '/approvalFlows/:key/versions/:versionNo/copy',
      audited('copyVersion', versionTarget),
      auth,
      authz,
      requires('approvalFlows.flows/view'),
      async (c, next) => {
        for (const key of allowed) if (await holds(c, key)) return next();
        return requireAction(c, 'approvalFlows.flows/configure');
      },
      describeRoute({
        tags,
        ...operation('approvalFlowsCopyVersion'),
        summary: 'Copy an approval version',
        description:
          'Creates a candidate with the files and people of a version, such as one that documents already use, so its people can be changed. Requires flows/view with flows/configure or flows/manage; using the copy requires flows/publish.',
        responses: {
          201: dataResponse(VersionSchema),
          ...apiErrorResponses,
          ...notFound,
        },
      }),
      apiValidator('param', VersionParams),
      async (c) => {
        const { key, versionNo } = c.req.valid('param');
        return c.json(
          {
            data: await management().copyVersion(
              await actorOf(c),
              key,
              versionNo,
            ),
          },
          201,
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsCopyVersion;
