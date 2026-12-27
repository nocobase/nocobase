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
  requireAction,
  tags,
  viewerOf,
  DocumentListQuery,
  DocumentSummarySchema,
  DocumentPageMeta,
  approvalRouteMiddleware,
  noStore,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListDocuments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/documents',
      auth,
      authz,
      noStore,
      async (c, next) => {
        if (c.req.query('mine') !== 'true' && !c.req.query('refKey'))
          await requireAction(c, 'approvalFlows.documents/view');
        await next();
      },
      describeRoute({
        tags,
        ...operation('approvalFlowsListDocuments'),
        summary: 'List documents',
        description:
          '`mine=true`: the documents I started, drafts included. With `refKey`, only matching documents the caller may see. Otherwise needs `approvalFlows.documents/view`. Newest first.',
        responses: {
          200: listResponse(DocumentSummarySchema, DocumentPageMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', DocumentListQuery),
      async (c) => {
        const query = c.req.valid('query');
        return c.json(
          await views().documents(await viewerOf(c, app, query.locale), {
            mine: query.mine === true,
            ...(query.mine === true &&
            query.status === (query.includePluginDrafts ? 'returned' : 'draft')
              ? { includePluginDrafts: query.includePluginDrafts }
              : {}),
            ...(query.refKey ? { refKey: query.refKey } : {}),
            page: query.page,
            pageSize: query.pageSize,
            ...(query.status ? { status: query.status.split(',') } : {}),
            ...(query.approvalKey ? { approvalKey: query.approvalKey } : {}),
            ...(query.versionNo !== undefined
              ? { versionNo: query.versionNo }
              : {}),
            ...(query.q ? { q: query.q } : {}),
            ...(query.sort ? { sort: query.sort } : {}),
          }),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListDocuments;
