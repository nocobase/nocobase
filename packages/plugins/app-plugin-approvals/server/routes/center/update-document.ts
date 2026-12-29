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
import { approvalDocumentsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  centerSchemas,
  tags,
  viewerOf,
  DocumentParams,
  UpdateDocumentBody,
  approvalRouteMiddleware,
  jsonLimit,
  precondition,
  changed,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsUpdateDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const { DocumentSchema } = centerSchemas(app);
    const router = approvalRouter();
    router.patch(
      '/approvalFlows/documents/:id{[0-9]+}',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsUpdateDocument'),
        summary: 'Change a draft or a returned document',
        description:
          'The applicant: a draft takes the `start` fields, a returned document the `resubmit` fields.',
        responses: {
          200: dataResponse(DocumentSchema),
          ...apiErrorResponses,
          ...notFound('There is no such document (`DOCUMENT_NOT_FOUND`).'),
          ...precondition(
            'The document is not a draft or returned (`INVALID_DOCUMENT_STATE`), or a field cannot be written (`FIELD_NOT_WRITABLE`).',
          ),
          ...changed,
        },
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', UpdateDocumentBody),
      async (c) => {
        const params = c.req.valid('param');
        const data = await documents().update(
          params.id,
          await viewerOf(c, app),
          c.req.valid('json').values,
        );
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsUpdateDocument;
