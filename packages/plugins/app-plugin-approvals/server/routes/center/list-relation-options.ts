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
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  KeyParams,
  RelationOptionsQuery,
  RelationOptionSchema,
  approvalRouteMiddleware,
  noStore,
  precondition,
  notFound,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsListRelationOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.get(
      '/approvalFlows/:key/relationOptions',
      auth,
      authz,
      noStore,
      describeRoute({
        tags,
        ...operation('approvalFlowsListRelationOptions'),
        summary: 'List records for an approval relation',
        description:
          'Requires a writable form field for the initiator or acting participant and system read access to its target records and snapshot columns.',
        responses: {
          200: listResponse(RelationOptionSchema, z.object({})),
          ...apiErrorResponses,
          ...precondition(
            'The relation is unavailable or read access to its snapshot columns was denied.',
          ),
          ...notFound('The approval or document was not found.'),
        },
      }),
      apiValidator('param', KeyParams),
      apiValidator('query', RelationOptionsQuery),
      async (c) => {
        const { key } = c.req.valid('param');
        const { field, documentId, taskId, targetKey, bindings, all, q } =
          c.req.valid('query');
        const data = await views().relationOptions(
          key,
          await viewerOf(c, app),
          field,
          documentId,
          targetKey,
          bindings
            ? (JSON.parse(bindings) as Record<string, unknown>)
            : undefined,
          all,
          q,
          taskId,
        );
        return c.json({ data, meta: {} });
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsListRelationOptions;
