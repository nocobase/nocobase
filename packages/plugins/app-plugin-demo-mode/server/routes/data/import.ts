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
/** `POST /api/demoMode/data/import`. */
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
      '/demoMode/data/import',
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
        summary: 'Generate demo data',
        operationId: 'demoModeImportData',
        description: description(
          'Runs the application-defined dataset steps and answers at once, with request write protection enabled; read the status for generation progress. This endpoint accepts no uploaded data. Existing generated data is refused with `DEMO_DATA_EXISTS`.',
        ),
        responses: {
          200: dataResponse(DemoDataStatusSchema),
          ...apiErrorResponses,
          400: busy,
          404: apiErrorResponse(
            404,
            'The application provides no demo data (`DEMO_DATA_UNAVAILABLE`).',
          ),
          409: apiErrorResponse(
            409,
            'Demo data is imported already (`DEMO_DATA_EXISTS`).',
          ),
        },
      }),
      apiValidator('json', LanguageInput),
      async (context) =>
        context.json({
          data: await container
            .resolve(demoWriteGuardToken)
            .runDemoData(() =>
              service.start(actor(context), context.req.valid('json').language),
            ),
        }),
    );
    return new Hono().route('/', router);
  });
export default route;
