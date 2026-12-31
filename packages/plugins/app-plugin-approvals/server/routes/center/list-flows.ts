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
import { z } from 'zod';
import {
  approvalManagementToken,
  approvalPackagesToken,
  approvalViewsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';
import {
  FlowListItemSchema,
  ApprovalFlowsError,
  approvalRouter,
  requireAction,
  tags,
  viewerOf,
  FlowCardSchema,
  FlowListQuery,
  TotalMeta,
  approvalRouteMiddleware,
  noStore,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListFlows: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows',
      auth,
      authz,
      noStore,
      async (c, next) => {
        if (c.get('approvalScopedKey') || c.req.query('startable') !== 'true')
          await requireAction(c, 'approvalFlows.flows/view');
        await next();
      },
      describeRoute({
        tags,
        ...operation('approvalFlowsListFlows'),
        summary: 'List approvals',
        description:
          '`startable=true`: the approvals the caller may start now (cards), which is unavailable to scoped keys. Otherwise approval management’s list with versions, draft, documents in flight and initiators, which needs `approvalFlows.flows/view`.',
        responses: {
          200: listResponse(
            z.union([FlowCardSchema, FlowListItemSchema]),
            z.intersection(
              TotalMeta,
              z.object({
                importFailures: z
                  .array(z.object({ key: z.string(), reason: z.string() }))
                  .optional(),
              }),
            ),
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', FlowListQuery),
      async (c) => {
        if (
          c.get('approvalScopedKey') &&
          c.req.valid('query').startable === true
        )
          throw new ApprovalFlowsError(
            'PERMISSION_DENIED',
            'Scoped keys cannot use personal approval views.',
          );
        const viewer = await viewerOf(c, app);
        if (c.req.valid('query').startable === true) {
          const data = await views().startable(viewer);
          return c.json({ data, meta: { total: data.length } });
        }
        const { category, q } = c.req.valid('query');
        const data = await container
          .resolve(approvalManagementToken)
          .list(viewer.locale, {
            ...(category ? { category } : {}),
            ...(q ? { q } : {}),
          });
        const importFailures = c.get('approvalScopedKey')
          ? []
          : await container.resolve(approvalPackagesToken).importFailures();
        return c.json({
          data,
          meta: {
            total: data.length,
            ...(importFailures.length ? { importFailures } : {}),
          },
        });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListFlows;
