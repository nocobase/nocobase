import {
  apiErrorHandler,
  apiErrorResponse,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  demoModeServiceToken,
  DemoModeStatusSchema,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/status';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/demoMode/status`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();

    return router.onError(apiErrorHandler).get(
      '/demoMode/status',
      describeRoute({
        tags: ['Demo mode'],
        summary: 'Read whether the application is a demo',
        operationId: 'demoModeStatus',
        // The sign-in page shows the demo notice before anyone signs in; this flag is public.
        security: [],
        description:
          'Whether Demo Mode is enabled. Needs no session or API key.',
        responses: {
          200: dataResponse(DemoModeStatusSchema),
          500: apiErrorResponse(500),
        },
      }),
      (context) =>
        context.json({
          data: { enabled: container.resolve(demoModeServiceToken).enabled },
        }),
    );
  });
export default route;
