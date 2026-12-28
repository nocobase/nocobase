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
  centerSchemas,
  tags,
  viewerOf,
  DocumentQuery,
  DocumentParams,
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsGetDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const { DocumentSchema } = centerSchemas(app);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/documents/:id{[0-9]+}',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsGetDocument'),
        summary: 'Read a document',
        description: `${PARTICIPANTS} The fields and buttons follow the caller’s identity on the document (api.md section 2.4); an administrator with \`approvalFlows.documents/view\` reads any, read-only.`,
        responses: {
          200: dataResponse(DocumentSchema),
          ...apiErrorResponses,
          ...notFound('There is no such document (`DOCUMENT_NOT_FOUND`).'),
        },
      }),
      apiValidator('param', DocumentParams),
      apiValidator('query', DocumentQuery),
      async (c) => {
        const params = c.req.valid('param');
        return c.json({
          data: await views().document(
            params.id,
            await viewerOf(c, app, c.req.valid('query').locale),
            c.req.valid('query').taskId,
          ),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsGetDocument;
