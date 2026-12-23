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
  requireAction,
  setAuditTargets,
  tags,
  viewerOf,
  DocumentParams,
  TerminateBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsTerminateDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/terminate',
      // Records the reason with the document once it is terminated.
      auditedWithResult('terminate', (c) => ({
        collection: 'approvalFlowDocuments',
        key: c.req.param('id') ?? '',
      })),
      auth,
      authz,
      async (c, next) => {
        await requireAction(
          c,
          'approvalFlows.documents/manage',
          'approvalFlows.documents/view',
        );
        await next();
      },
      describeRoute({
        tags,
        ...operation('approvalFlowsTerminateDocument'),
        summary: 'Terminate a document',
        description:
          'Needs `approvalFlows.documents/manage`. Ends a running or returned document; the reason is required. Set skipHooks to true to bypass failing business hooks.',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', TerminateBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const { document: data, replayed } =
          await documents().terminateWithReplay(
            params.id,
            await viewerOf(c, app),
            {
              requestId: requestIdOf(body),
              reason: body.reason,
              skipHooks: body.skipHooks === true,
            },
          );
        // A retried request changed nothing, so the audit trail skips it; the recorded reason stays the first one.
        if (replayed) c.header('Idempotency-Replayed', 'true');
        setAuditTargets(c, {
          targets: [
            {
              collection: 'approvalFlowDocuments',
              key: {
                id: params.id,
                reason: body.reason,
                ...(body.skipHooks ? { hooksSkipped: true } : {}),
              },
            },
          ],
        });
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsTerminateDocument;
