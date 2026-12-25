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
  ConfigurationView,
  demoConfigurationToken,
  configurationAccess,
  canManageConfiguration,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/configuration';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/demoMode/configuration`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();

    const service = container.resolve(demoConfigurationToken);
    const responses = {
      200: dataResponse(ConfigurationView),
      ...apiErrorResponses,
      404: apiErrorResponse(404),
    };
    router.onError(apiErrorHandler).get(
      '/demoMode/configuration',
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      configurationAccess(service, 'read'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'demoMode.configuration/read' }),
        tags: ['DemoMode'],
        summary: 'Read demo configuration and registered adapters',
        operationId: 'demoModeGetConfiguration',
        responses,
      }),
      async (c) =>
        c.json({
          data: {
            ...(await service.read()),
            canManage: await canManageConfiguration(c),
          },
        }),
    );
    return new Hono().route('/', router);
  });
export default route;
