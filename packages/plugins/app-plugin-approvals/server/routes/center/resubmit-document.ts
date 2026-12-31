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
  ResubmitBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
  valuesOf,
  type RunDocumentAction,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsResubmitDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const run: RunDocumentAction = (target, viewer, body) =>
      documents().resubmit(target, viewer, {
        requestId: requestIdOf(body),
        runId: body.runId as string | undefined,
        revision: body.revision as number | undefined,
        ...(valuesOf(body) ? { values: valuesOf(body)! } : {}),
      });
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/resubmit',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsResubmitDocument'),
        summary: 'Resubmit a returned document',
        description:
          'Only the applicant. Send the returned runId and revision to start one round on the locked version. Repeat the original request to read the current authorized document. Older clients may omit both only for the first return or to confirm an existing request.',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', ResubmitBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await run(params.id, await viewerOf(c, app), body);
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsResubmitDocument;
