import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  apiErrorResponses,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  listConnections,
  type ExplorerDatabaseConfig,
  ConnectionSummarySchema,
  tags,
  databaseUnavailable,
  requireExplorerAccess,
  noStore,
  requireDatabase,
  explorerErrorHandler,
} from '@nocobase/app-plugin-database-explorer/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/databaseExplorer/connections`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const logger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('database-explorer')
      : undefined;
    const config = (): ExplorerDatabaseConfig | undefined =>
      app.config.get<ExplorerDatabaseConfig>('database');
    router.onError(explorerErrorHandler(logger)).get(
      '/databaseExplorer/connections',
      noStore,
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireExplorerAccess,
      requireDatabase(container),
      describeRoute({
        tags,
        summary: 'List the configured database connections',
        operationId: 'databaseExplorerListConnections',
        description:
          'Every connection in the application configuration, in one unpaged response with `meta.total`. Reading the list opens no database. Requires the `resource:databaseExplorer/read` grant.',
        responses: {
          200: listResponse(ConnectionSummarySchema),
          ...apiErrorResponses,
          503: databaseUnavailable,
        },
      }),
      (context) => {
        const { items } = listConnections(config());
        return context.json({ data: items, meta: { total: items.length } });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
