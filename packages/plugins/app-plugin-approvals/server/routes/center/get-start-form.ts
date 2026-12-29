import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  StartFormQuery,
  KeyParams,
  StartFormSchema,
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
  precondition,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsGetStartForm: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/startForm',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsGetStartForm'),
        summary: 'Read an approval’s start form',
        description: `${PARTICIPANTS} The current version and the \`start\` fields with their access. An optional requestId checks for your own previously created document without restarting it.`,
        responses: {
          200: dataResponse(StartFormSchema),
          ...apiErrorResponses,
          ...precondition(
            'The approval is disabled or has no current version (`APPROVAL_DISABLED`).',
          ),
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator('query', StartFormQuery),
      async (c) =>
        c.json({
          data: await views().startForm(
            c.req.valid('param').key,
            await viewerOf(c, app, c.req.valid('query').locale),
            c.req.valid('query').requestId,
            c.req.valid('query').draftId,
          ),
        }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetStartForm;
