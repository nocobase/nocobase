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
  apiValidator,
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
  LanguageInput,
  description,
  busy,
  requireDataAccess,
  actor,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/data';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/data/reset`. */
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
      '/demoMode/data/reset',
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
        summary: 'Reset the demo data',
        operationId: 'demoModeResetData',
        description: description(
          'Runs the required application-wide business cleanup, then generates the dataset again, and answers once the reset is claimed; read the status for its progress. Demo accounts the new import creates again keep their sessions and Permission Sets throughout. Preserves system configuration and the environment model. Requires enabled demo mode; this does not restore previous business data if the import fails.',
        ),
        responses: {
          200: dataResponse(DemoDataStatusSchema),
          ...apiErrorResponses,
          400: busy,
          404: apiErrorResponse(
            404,
            'The application provides no demo data (`DEMO_DATA_UNAVAILABLE`).',
          ),
        },
      }),
      apiValidator('json', LanguageInput),
      async (context) =>
        context.json({
          data: await container
            .resolve(demoWriteGuardToken)
            .runDemoData(() =>
              service.reset(actor(context), context.req.valid('json').language),
            ),
        }),
    );
    return new Hono().route('/', router);
  });
export default route;
