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
  VersionEditorSchema,
  PatchEnvQuery,
  PatchEnvBody,
  VersionParams,
  approvalRouter,
  approvalRouteMiddleware,
  jsonLimit,
  managementNotFound as notFound,
  actorOf,
  draftChanged,
  versionTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsEditVersionEnv: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const CONFIGURE = requires(
      'approvalFlows.flows/configure',
      'approvalFlows.flows/view',
    );
    const router = approvalRouter();
    router.patch(
      '/approvalFlows/:key/versions/:versionNo/env',
      audited('versionEnv', versionTarget),
      auth,
      authz,
      CONFIGURE,
      describeRoute({
        tags,
        ...operation('approvalFlowsEditVersionEnv'),
        summary: 'Change the people of a selected approval version',
        description:
          'Update the selected version’s local personnel using its revision. Requires approvalFlows.flows/view and approvalFlows.flows/configure, plus approvalFlows.flows/publish for the active version. Use namesOnly=true to keep fileList without file contents.',
        responses: {
          200: dataResponse(VersionEditorSchema),
          ...apiErrorResponses,
          ...notFound,
          ...draftChanged,
        },
      }),
      jsonLimit,
      apiValidator('param', VersionParams),
      apiValidator('query', PatchEnvQuery),
      apiValidator('json', PatchEnvBody),
      async (c) => {
        const saved = await management().patchEnv(
          await actorOf(c),
          c.req.valid('param').key,
          c.req.valid('json'),
          c.req.valid('param').versionNo,
        );
        return c.json({
          data:
            c.req.valid('query').namesOnly === 'true'
              ? { ...saved, files: {} }
              : saved,
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsEditVersionEnv;
