import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalDocumentsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  CommentBody,
  DocumentParams,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
  type RunDocumentAction,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsCommentDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const run: RunDocumentAction = (target, viewer, body) =>
      documents().comment(target, viewer, {
        requestId: requestIdOf(body),
        comment: body['comment'] as string,
        ...(typeof body['taskId'] === 'string'
          ? { taskId: body['taskId'] }
          : {}),
      });
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/comment',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsCommentDocument'),
        summary: 'Comment on a document',
        description:
          'The applicant, an assignee or a copied person; writes the timeline only. Supply an assigned pending task ID to record a comment for that seat.',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', CommentBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await run(params.id, await viewerOf(c, app), body);
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsCommentDocument;
