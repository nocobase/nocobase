import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  PLUGINS_ACCESS,
  FoundationPluginCatalog,
  PluginSchema,
  PluginsMetaSchema,
  PluginsQuery,
  tags,
  applicationRoot,
} from '@nocobase/app-plugin-foundation/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/foundation/plugins`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();

    const catalog = new FoundationPluginCatalog({
      rootDir: applicationRoot(app),
      serverPlugins: () => app.registeredServerPlugins,
    });
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    router
      .onError((error, context) => apiErrorHandler(error, context))
      .get(
        '/foundation/plugins',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        async (context, next) => {
          await context.get('authz').require(PLUGINS_ACCESS);
          await next();
        },
        describeRoute({
          tags,
          summary: 'List the plugins the application uses',
          operationId: 'foundationListPlugins',
          description:
            'Lists the application plugins the application declares or registers, with their installed versions, where they come from, the names and descriptions their package.json declares under `nocobase`, and the registration state `pnpm nocobase plugin inspect` reports. Reads installed manifests only; nothing is scanned or written. Requires the `read` action of the `foundation.plugins` settings item.',
          responses: {
            200: listResponse(PluginSchema, PluginsMetaSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', PluginsQuery),
        async (context) => {
          const { client } = context.req.valid('query');
          // The list describes this application's code to an administrator: no shared cache may keep it.
          context.header('Cache-Control', 'private, no-store');
          return context.json(
            await catalog.list(
              client === undefined
                ? undefined
                : Array.isArray(client)
                  ? client
                  : [client],
            ),
          );
        },
      );
    return new Hono().route('/', router);
  });

export default route;
