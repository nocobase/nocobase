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
  PassphraseInput,
  verifyResetPassphrase,
  dataView,
  busy,
  requireDataAccess,
  actor,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/data';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/data/resetWithPassphrase`. */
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
      '/demoMode/data/resetWithPassphrase',
      authentication.required(),
      authorization.middleware(),
      requireDataAccess(container, 'read'),
      describeRoute({
        security: [{ cookieAuth: [] }],
        ...cliRoute(false),
        tags,
        summary: 'Reset demo data with the deployment passphrase',
        operationId: 'demoModeResetWithPassphrase',
        description:
          'Requires a browser session, demoMode.data/read and the reset passphrase. Resets in the current dataset language. Five consecutive incorrect attempts lock this operation across the site for 15 minutes.',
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
      apiValidator('json', PassphraseInput),
      async (context) => {
        const status = await container
          .resolve(demoWriteGuardToken)
          .runDemoData(async () => {
            await verifyResetPassphrase(
              app,
              context.req.valid('json').password,
            );
            return service.reset(actor(context));
          });
        return context.json({
          data: {
            ...(await dataView(context, status)),
            canResetWithPassphrase: true,
          },
        });
      },
    );
    return new Hono().route('/', router);
  });
export default route;
