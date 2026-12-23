import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  cliRoute,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  demoWriteGuardToken,
  demoDataToken,
  tags,
  DemoDataStatusSchema,
  description,
  busy,
  requireDataAccess,
  actor,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/data';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/data/clear`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const service = container.resolve(demoDataToken);
    router.onError(apiErrorHandler).post(
      '/demoMode/data/clear',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireDataAccess(container, 'manage'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'demoMode.data/manage',
          requiresAll: ['demoMode.data/read'],
        }),
        tags,
        summary: 'Clear the demo data',
        operationId: 'demoModeClearData',
        description: description(
          'Runs the required application-wide business cleanup, including visitor additions, and disables tracked demo accounts for reuse except the executing administrator and their existing permissions. Preserves system configuration and the environment model. Requires enabled demo mode; cleanup also runs before the first import.',
        ),
        responses: {
          200: dataResponse(DemoDataStatusSchema),
          ...apiErrorResponses,
          400: busy,
          404: apiErrorResponse(
            404,
            'The application provides no demo dataset (`DEMO_DATA_UNAVAILABLE`), or demo mode is disabled (`DEMO_MODE_REQUIRED`).',
          ),
        },
      }),
      async (context) =>
        context.json({
          data: await container
            .resolve(demoWriteGuardToken)
            .runDemoData(() => service.clear(actor(context))),
        }),
    );
    return new Hono().route('/', router);
  });
export default route;
