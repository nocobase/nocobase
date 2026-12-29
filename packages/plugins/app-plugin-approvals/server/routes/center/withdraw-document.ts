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
  RequestBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
  type RunDocumentAction,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsWithdrawDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const run: RunDocumentAction = (target, viewer, body) =>
      documents().withdraw(target, viewer, requestIdOf(body));
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/withdraw',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsWithdrawDocument'),
        summary: 'Withdraw a running document',
        description:
          'Takes the document back to the applicant (`returned`, `revisionCause` `withdraw`), who changes and resubmits it or cancels it. The applicant, as the approval’s withdraw rule allows (`WITHDRAW_NOT_ALLOWED`, `metadata.rule`).',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', RequestBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await run(params.id, await viewerOf(c, app), body);
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsWithdrawDocument;
