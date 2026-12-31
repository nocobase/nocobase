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
  auditedWithResult,
  setAuditTargets,
  tags,
  viewerOf,
  DocumentParams,
  ExecuteActionBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsExecuteAction: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id/executeAction',
      auditedWithResult('executeAction', (c) => ({
        collection: 'approvalFlowDocuments',
        key: c.req.param('id') ?? '',
      })),
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsExecuteAction'),
        summary: 'Execute a registered approval action',
        description:
          'For people with document access and the role required by the enabled action. Administrator actions require approvalFlows.documents/manage. Task actions require the pending assignee.',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', ExecuteActionBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const {
          document: data,
          replayed,
          eventId,
        } = await documents().executeAction(
          params.id,
          await viewerOf(c, app),
          body,
        );
        if (replayed) c.header('Idempotency-Replayed', 'true');
        setAuditTargets(c, {
          targets: [
            {
              collection: 'approvalFlowDocuments',
              key: { id: params.id, action: body.key, eventId },
            },
          ],
        });
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsExecuteAction;
