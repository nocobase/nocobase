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
  DocumentParams,
  SubmitBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
  valuesOf,
  type RunDocumentAction,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsSubmitDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const run: RunDocumentAction = (target, viewer, body) =>
      documents().submit(target, viewer, {
        versionId: String(body.versionId),
        revision: Number(body.revision),
        requestId: requestIdOf(body),
        ...(valuesOf(body) ? { values: valuesOf(body)! } : {}),
      });
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/submit',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsSubmitDocument'),
        summary: 'Submit a draft',
        description:
          'The applicant, who must be an initiator of the current version. Retry with the original requestId, version, revision and values to read the current document.',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', SubmitBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await run(params.id, await viewerOf(c, app), body);
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsSubmitDocument;
