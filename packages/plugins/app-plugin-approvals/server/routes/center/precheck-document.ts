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
import {
  approvalDocumentsToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  precheckSchemas,
  PrecheckResultSchema,
  DocumentParams,
  approvalRouteMiddleware,
  jsonLimit,
  noStore,
  precondition,
  changed,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsPrecheckDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const precheck = precheckSchemas(
      container.resolve(approvalExtensionsToken),
    );
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/precheck',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsPrecheckDocument'),
        summary: 'Preview approval hooks or a registered action',
        description:
          'Available to the applicant before submitting or the assigned actor before handling a task. For extensions the same role and target checks apply as on executeAction. Runs in a rollback-only transaction.',
        responses: {
          200: dataResponse(PrecheckResultSchema),
          ...apiErrorResponses,
          ...precondition(
            'The operation is invalid or a hook failed (`HOOK_FAILED`).',
          ),
          ...changed,
          ...notFound('The approval document was not found.'),
        },
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', precheck.body),
      async (c) => {
        const { id } = c.req.valid('param');
        const body = c.req.valid('json');
        const viewer = await viewerOf(c, app);
        return c.json({
          data: await documents().precheck(id, viewer, precheck.input(body)),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsPrecheckDocument;
