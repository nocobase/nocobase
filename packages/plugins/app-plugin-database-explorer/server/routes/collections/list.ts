import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import {
  listCollections,
  type ExplorerDatabaseConfig,
  CollectionEntrySchema,
  ConnectionParams,
  ListCollectionsQuery,
  tags,
  connectionErrors,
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
/** `GET /api/databaseExplorer/connections/:connection/collections`. */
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
      '/databaseExplorer/connections/:connection/collections',
      noStore,
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireExplorerAccess,
      requireDatabase(container),
      describeRoute({
        tags,
        summary: 'List the Collections of a connection',
        operationId: 'databaseExplorerListCollections',
        description:
          "Requires databaseExplorer/read. Pages by `pageToken`: pass `meta.nextPageToken` back unchanged; it is absent on the last page. A token that is not one this list issued answers 400 `INVALID_CURSOR`. `refresh=true` on the first page drops the connection's cached definitions first.",
        responses: {
          200: listResponse(CollectionEntrySchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            "A malformed `pageSize`, `pageToken` or `refresh` (`INVALID_INPUT`, domain `app`), a `pageToken` this list did not issue (`INVALID_CURSOR`), listing options that do not suit the connection (`INVALID_LIST_OPTIONS`), or a table whose name collides with another under the connection's naming rules (`COLLECTION_UNRESOLVABLE`).",
          ),
          ...connectionErrors,
        },
      }),
      apiValidator('param', ConnectionParams),
      apiValidator('query', ListCollectionsQuery),
      async (context) => {
        const { connection } = context.req.valid('param');
        const query = context.req.valid('query');
        const page = await listCollections(manager(), config(), connection, {
          ...(query.pageSize === undefined ? {} : { pageSize: query.pageSize }),
          ...(query.pageToken === undefined
            ? {}
            : { pageToken: query.pageToken }),
          ...(query.refresh === 'true' ? { refresh: true } : {}),
        });
        return context.json({
          data: page.items,
          meta:
            page.nextPageToken === undefined
              ? {}
              : { nextPageToken: page.nextPageToken },
        });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
