import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import {
  readPhysicalCollection,
  type ExplorerDatabaseConfig,
  CollectionParams,
  PhysicalCollectionDetailSchema,
  tags,
  connectionErrors,
  collectionErrors,
  RefreshQuery,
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
/** `GET /api/databaseExplorer/connections/:connection/collections/:collection/physicalSchema`. */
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
    const manager = () => container.resolve(databaseManagerToken);
    router.onError(explorerErrorHandler(logger)).get(
      '/databaseExplorer/connections/:connection/collections/:collection/physicalSchema',
      noStore,
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireExplorerAccess,
      requireDatabase(container),
      describeRoute({
        tags,
        summary: 'Get the physical schema behind a Collection',
        operationId: 'databaseExplorerGetPhysicalSchema',
        description:
          'Requires databaseExplorer/read. Runs a full inspection of the table or view on every request, so it is read separately from the Collection definition.',
        responses: {
          200: dataResponse(PhysicalCollectionDetailSchema),
          ...apiErrorResponses,
          ...connectionErrors,
          ...collectionErrors,
        },
      }),
      apiValidator('param', CollectionParams),
      apiValidator('query', RefreshQuery),
      async (context) => {
        const { connection, collection } = context.req.valid('param');
        const { refresh } = context.req.valid('query');
        const data = await readPhysicalCollection(
          manager(),
          config(),
          connection,
          collection,
          { refresh: refresh === 'true' },
        );
        return context.json({ data });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
