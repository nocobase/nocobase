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
import { z } from 'zod';
import { approvalViewsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  DisplayLocaleQuery,
  KeyParams,
  PathStepSchema,
  PreviewPathBody,
  approvalRouteMiddleware,
  jsonLimit,
  PARTICIPANTS,
  precondition,
} from '@nocobase/app-plugin-approvals/server/route-kit';

const approvalFlowsPreviewPath: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const {
      personalAuth: auth,
      authz,
      operation,
    } = approvalRouteMiddleware(app);
    const views = () => container.resolve(approvalViewsToken);
    const router = approvalRouter();
    router.post(
      '/approvalFlows/:key/previewPath',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsPreviewPath'),
        summary: 'Preview a document’s path',
        description: `${PARTICIPANTS} The nodes and people a document with \`values\` would go through if the caller submitted it now. Changes nothing.`,
        responses: {
          200: dataResponse(z.array(PathStepSchema)),
          ...apiErrorResponses,
          ...precondition(
            'The approval is disabled or has no current version (`APPROVAL_DISABLED`).',
          ),
        },
      }),
      jsonLimit,
      apiValidator('param', KeyParams),
      apiValidator('query', DisplayLocaleQuery),
      apiValidator('json', PreviewPathBody),
      async (c) =>
        c.json({
          data: await views().previewPath(
            c.req.valid('param').key,
            await viewerOf(c, app, c.req.valid('query').locale),
            c.req.valid('json').values,
            c.req.valid('json'),
          ),
        }),
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsPreviewPath;
