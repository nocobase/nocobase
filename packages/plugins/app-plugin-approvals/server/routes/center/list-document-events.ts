import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  CursorMeta,
  CursorQuery,
  DocumentParams,
  EventSchema,
  approvalRouteMiddleware,
  noStore,
  PARTICIPANTS,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListDocumentEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/documents/:id{[0-9]+}/events',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsListDocumentEvents'),
        summary: 'List a document’s timeline',
        description: `${PARTICIPANTS} Every run’s events in order; an administrator with \`approvalFlows.documents/view\` reads any.`,
        responses: {
          200: listResponse(EventSchema, CursorMeta),
          ...apiErrorResponses,
          ...notFound('There is no such document (`DOCUMENT_NOT_FOUND`).'),
        },
      }),
      apiValidator('param', DocumentParams),
      apiValidator('query', CursorQuery),
      async (c) => {
        const params = c.req.valid('param');
        const query = c.req.valid('query');
        return c.json(
          await views().events(
            params.id,
            await viewerOf(c, app, query.locale),
            {
              pageSize: query.pageSize,
              ...(query.pageToken ? { pageToken: query.pageToken } : {}),
            },
          ),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListDocumentEvents;
