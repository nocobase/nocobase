import { approvalManagementToken } from '@nocobase/app-plugin-approvals/server/tokens';
import { Hono } from 'hono';
import {
  apiErrorResponse,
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
  PatchSettingsBody,
  SettingsSchema,
  KeyParams,
  approvalRouter,
  approvalRouteMiddleware,
  jsonLimit,
  managementPrecondition as precondition,
  managementNotFound as notFound,
  actorOf,
  flowTarget,
  requires,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const approvalFlowsPatchSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const management = () => container.resolve(approvalManagementToken);
    const PUBLISH = requires(
      'approvalFlows.flows/publish',
      'approvalFlows.flows/view',
    );
    const router = approvalRouter();
    router.patch(
      '/approvalFlows/:key/settings',
      audited('settings', flowTarget),
      auth,
      authz,
      PUBLISH,
      describeRoute({
        tags,
        ...operation('approvalFlowsPatchSettings'),
        summary: 'Enable or disable an approval',
        description:
          'Requires approvalFlows.flows/publish and approvalFlows.flows/view. Enabling needs a validated current version.',
        responses: {
          200: dataResponse(SettingsSchema),
          ...apiErrorResponses,
          ...notFound,
          ...precondition(
            'The current version needs activation first (`NO_CURRENT_VERSION`).',
          ),
          409: apiErrorResponse(
            409,
            'The settings changed meanwhile (`SETTINGS_CHANGED`): reload them.',
          ),
        },
      }),
      jsonLimit,
      apiValidator('param', KeyParams),
      apiValidator('json', PatchSettingsBody),
      async (c) =>
        c.json({
          data: await management().patchSettings(
            await actorOf(c),
            c.req.valid('param').key,
            c.req.valid('json'),
          ),
        }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsPatchSettings;
