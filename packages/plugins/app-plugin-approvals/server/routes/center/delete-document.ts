import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalDocumentsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  DocumentParams,
  approvalRouteMiddleware,
  precondition,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsDeleteDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const router = approvalRouter();
    router.delete(
      '/approvalFlows/documents/:id{[0-9]+}',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsDeleteDocument'),
        summary: 'Delete a draft',
        description: 'The applicant deletes their draft.',
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          ...notFound('There is no such document (`DOCUMENT_NOT_FOUND`).'),
          ...precondition(
            'Only a draft can be deleted (`INVALID_DOCUMENT_STATE`).',
          ),
        },
      }),
      apiValidator('param', DocumentParams),
      async (c) => {
        await documents().remove(
          c.req.valid('param').id,
          await viewerOf(c, app),
        );
        return c.body(null, 204);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsDeleteDocument;
