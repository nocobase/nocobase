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
  ConfigurationInput,
  ConfigurationView,
  demoConfigurationToken,
  demoWriteGuardToken,
  configurationAccess,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/configuration';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `PUT /api/demoMode/configuration/collections`. */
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
    router.onError(apiErrorHandler).put(
      '/demoMode/configuration/collections',
      container.resolve(authenticationToken).required({ scopedKeys: true }),
      container.resolve(authorizationToken).middleware(),
      configurationAccess(service, 'manage'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({
          action: 'demoMode.configuration/manage',
          requiresAll: ['demoMode.configuration/read'],
        }),
        tags: ['DemoMode'],
        description:
          'Browser writes require password sign-in (DEMO_PASSWORD_REQUIRED).',
        summary: 'Configure demo collections',
        operationId: 'demoModeConfigurecollections',
        responses: {
          ...responses,
          400: apiErrorResponse(400),
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', ConfigurationInput.collections),
      async (c) => {
        const input = c.req.valid('json');
        return c.json({
          data: await container
            .resolve(demoWriteGuardToken)
            .runDemoData(() =>
              service.save('collections', input.expectedRevision, input.value),
            ),
        });
      },
    );
    return new Hono().route('/', router);
  });
export default route;
