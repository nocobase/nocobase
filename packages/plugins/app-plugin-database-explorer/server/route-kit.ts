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
  504: apiErrorResponse(
    504,
    'The connection did not answer in time (`INSPECTION_TIMEOUT`).',
  ),
};

/** What a route reading one Collection answers when the Collection exists but cannot be resolved. */
export const collectionErrors: Record<
  number,
  ReturnType<typeof apiErrorResponse>
> = {
  400: apiErrorResponse(
    400,
    "The Collection's stored metadata and its table disagree, or its name collides with another table (`COLLECTION_UNRESOLVABLE`; `error.metadata.issues` lists the resolution issue codes such as `COLLECTION_NAME_CONFLICT` or `COLLECTION_SCHEMA_DRIFT`). Retrying does not help.",
  ),
};

/**
 * Keeps every answer out of shared and browser caches. A schema is not a
 * secret, but it is only for those holding the page grant, and a cached copy
 * would outlive both that grant and the schema it describes.
 */
export const noStore: MiddlewareHandler = async (context, next) => {
  context.header('Cache-Control', 'private, no-store');
  await next();
};

/** Failures an operator needs to hear about: the database, not the caller, is at fault. */
const LOGGED_FAILURES: ReadonlySet<DatabaseExplorerErrorCode> = new Set([
  'CONNECTION_UNAVAILABLE',
  'CONNECTION_UNREACHABLE',
  'SCHEMA_READ_DENIED',
  'COLLECTION_UNRESOLVABLE',
  'INSPECTION_TIMEOUT',
]);

function toApiError(error: DatabaseExplorerError): ApiError {
  return new ApiError({
    status: error.status,
    reason: error.code,
    domain: DATABASE_EXPLORER_NAMESPACE,
    message: error.message,
    ...(error.metadata === undefined ? {} : { metadata: error.metadata }),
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

/** Render explorer errors and log failed reads without exposing connection details. */
export const explorerErrorHandler =
  (
    logger: Pick<ReturnType<ExplorerLogging['getLogger']>, 'warn'> | undefined,
  ): ErrorHandler =>
  (error, context) => {
    const response = apiErrorHandler(
      error instanceof DatabaseExplorerError ? toApiError(error) : error,
      context,
    );
    if (
      error instanceof DatabaseExplorerError &&
      LOGGED_FAILURES.has(error.code)
    ) {
      // Only the classification is recorded. A driver's connection error
      // quotes the host, database, and account it failed to reach, so
      // writing the cause here would put into the log file exactly what
      // the response body goes to such lengths to withhold -- and a log is
      // the easier of the two to copy into an issue. The connection name
      // and request id are the application's own, and are what tie this
      // line to the response a person reports.
      const requestId: unknown = context.get('requestId' as never);
      logger?.warn(
        {
          event: 'connection.unreadable',
          code: error.code,
          cause: classifyCause(error.cause),
          connection: context.req.param('connection'),
          ...(typeof requestId === 'string' ? { requestId } : {}),
        },
        'A connection could not be read.',
      );
    }
    return response;
  };

/** The error the read helpers throw, for a route that adds a check of its own. */
export { DatabaseExplorerError } from './types.js';

/** Reusable RefreshQuery for this plugin's API routes. */
export { RefreshQuery } from './routes/schemas.js';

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
