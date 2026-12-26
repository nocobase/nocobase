import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  cliRoute,
  apiErrorHandler,
  apiErrorResponses,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  demoDataToken,
  tags,
  DemoDataStatusSchema,
  dataView,
  hasResetPassphrase,
  description,
  requireDataAccess,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/data';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/demoMode/data`. */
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
    router.onError(apiErrorHandler).get(
      '/demoMode/data',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireDataAccess(container, 'read'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'demoMode.data/read' }),
        tags,
        summary: 'Get the demo data status',
        operationId: 'demoModeGetData',
        description: description(
          'Whether demo data is imported, how far an import has got, and the accounts each language creates.',
        ),
        responses: {
          200: dataResponse(DemoDataStatusSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: {
            ...(await dataView(context, await service.status())),
            canResetWithPassphrase: hasResetPassphrase(app),
          },
        }),
    );
    return new Hono().route('/', router);
  });
export default route;
