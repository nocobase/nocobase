import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import type { ServiceToken } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { isSchemaInspectorError } from './errors.js';
import {
  DatabaseExplorerError,
  type DatabaseExplorerErrorCode,
} from './types.js';
import type { MiddlewareHandler } from 'hono';
import type { ErrorHandler } from 'hono';
/**
 * The page this plugin owns. The Client Route declares the same resource, so a
 * single `page:database-explorer/access` grant governs both the navigation
 * entry and a direct call to these endpoints.
 */
export const DATABASE_EXPLORER_PAGE: string = 'database-explorer';

/**
 * The plugin's URL namespace, which is also the domain of its error reasons.
 */
export const DATABASE_EXPLORER_NAMESPACE: string = 'databaseExplorer';

/**
 * Failures of a database this application could not read, which an operator
 * needs to hear about.
 */
export const tags: string[] = ['DatabaseExplorer'];

/** Every route can answer 503 `DATABASE_UNAVAILABLE` when the application is configured without a database. */
export const databaseUnavailable: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    503,
    'The application is configured without a database (`DATABASE_UNAVAILABLE`).',
  );

/** What a route reading one connection answers when that connection cannot be read. */
export const connectionErrors: Record<
  number,
  ReturnType<typeof apiErrorResponse>
> = {
  404: apiErrorResponse(
    404,
    'The connection is not configured (`CONNECTION_NOT_FOUND`) or, for a Collection route, the Collection does not exist on it (`COLLECTION_NOT_FOUND`).',
  ),
  503: apiErrorResponse(
    503,
    'The application is configured without a database (`DATABASE_UNAVAILABLE`), or the connection cannot be opened (`CONNECTION_UNAVAILABLE`), reached (`CONNECTION_UNREACHABLE`) or inspected with its account (`SCHEMA_READ_DENIED`). The body never quotes the driver error.',
  ),
};

const UNREADABLE_CONNECTION: ReadonlySet<DatabaseExplorerErrorCode> = new Set([
  'CONNECTION_UNAVAILABLE',
  'CONNECTION_UNREACHABLE',
  'SCHEMA_READ_DENIED',
]);

function toApiError(error: DatabaseExplorerError): ApiError {
  return new ApiError({
    status: error.status,
    reason: error.code,
    domain: DATABASE_EXPLORER_NAMESPACE,
    message: error.message,
    cause: error,
  });
}

/**
 * Names the kind of failure underneath without quoting it. An inspector error
 * carries a stable code; anything else is identified by its constructor name,
 * which no driver puts a credential in.
 */
function classifyCause(cause: unknown): string {
  if (isSchemaInspectorError(cause)) return cause.code;
  return cause instanceof Error ? cause.name : typeof cause;
}
/** Check the Database Explorer page grant. */
export const requireExplorerAccess: MiddlewareHandler<
  AuthorizationEnv
> = async (context, next) => {
  const allowed = await context.get('authz').can({
    resource: { type: 'page', id: DATABASE_EXPLORER_PAGE },
    action: 'access',
  });
  if (!allowed) {
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'DATABASE_EXPLORER_FORBIDDEN',
      domain: DATABASE_EXPLORER_NAMESPACE,
      message: 'Database Explorer access is required.',
    });
  }
  await next();
};
/** Require a configured database without opening it. */
export const requireDatabase =
  (
    container: AppPluginApplication['container'],
  ): MiddlewareHandler<AuthorizationEnv> =>
  async (_context, next) => {
    // `database.default: none` leaves the Manager unregistered while the
    // configuration may still list connections. Reporting those would offer
    // a list of databases that cannot be opened.
    if (!container.has(databaseManagerToken)) {
      throw new ApiError({
        status: 'UNAVAILABLE',
        reason: 'DATABASE_UNAVAILABLE',
        domain: DATABASE_EXPLORER_NAMESPACE,
        message: 'This application is configured without a database.',
      });
    }
    await next();
  };
type ExplorerLogging =
  typeof loggingToken extends ServiceToken<infer T> ? T : never;

/** Render explorer errors and log unreadable connections without exposing connection details. */
export const explorerErrorHandler =
  (
    logger: Pick<ReturnType<ExplorerLogging['getLogger']>, 'warn'> | undefined,
  ): ErrorHandler =>
  (error, context) => {
    if (
      error instanceof DatabaseExplorerError &&
      UNREADABLE_CONNECTION.has(error.code)
    ) {
      // Only the classification is recorded. A driver's connection error
      // quotes the host, database, and account it failed to reach, so
      // writing the cause here would put into the log file exactly what
      // the response body goes to such lengths to withhold -- and a log is
      // the easier of the two to copy into an issue.
      logger?.warn(
        {
          event: 'connection.unreadable',
          code: error.code,
          cause: classifyCause(error.cause),
        },
        'A connection could not be read.',
      );
    }
    return apiErrorHandler(
      error instanceof DatabaseExplorerError ? toApiError(error) : error,
      context,
    );
  };

/** Reusable listConnections for this plugin's API routes. */
export { listConnections } from './explorer.js';

/** Reusable ExplorerDatabaseConfig for this plugin's API routes. */
export { type ExplorerDatabaseConfig } from './explorer.js';

/** Reusable ConnectionSummarySchema for this plugin's API routes. */
export { ConnectionSummarySchema } from './routes/schemas.js';

/** Reusable listCollections for this plugin's API routes. */
export { listCollections } from './explorer.js';

/** Reusable CollectionEntrySchema for this plugin's API routes. */
export { CollectionEntrySchema } from './routes/schemas.js';

/** Reusable ConnectionParams for this plugin's API routes. */
export { ConnectionParams } from './routes/schemas.js';

/** Reusable ListCollectionsQuery for this plugin's API routes. */
export { ListCollectionsQuery } from './routes/schemas.js';

/** Reusable readCollection for this plugin's API routes. */
export { readCollection } from './explorer.js';

/** Reusable CollectionDetailSchema for this plugin's API routes. */
export { CollectionDetailSchema } from './routes/schemas.js';

/** Reusable CollectionParams for this plugin's API routes. */
export { CollectionParams } from './routes/schemas.js';

/** Reusable readPhysicalCollection for this plugin's API routes. */
export { readPhysicalCollection } from './explorer.js';

/** Reusable PhysicalCollectionDetailSchema for this plugin's API routes. */
export { PhysicalCollectionDetailSchema } from './routes/schemas.js';
