import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import type { Context } from 'hono';
import {
  checkViewQuery,
  type TableView,
  type TableViewConfig,
} from '../shared/table-views.js';
import {
  TableViewsService,
  tableViewError,
  type RegisteredTableSource,
  type TableViewReader,
} from './providers/table-views.js';
import { viewQueryError } from './query.js';
import { tableViewSourcesToken } from './tokens.js';
/** Reusable Env for this plugin's API routes. */
export type Env = AuthEnv & AuthorizationEnv;

/**
 * The business action of each operation, for the command line and the quality seed: reading a table's settings,
 * writing one's own, and changing everyone's default.
 */
export const ACTIONS = {
  read: { 'x-cli': { action: 'tableViews/read' } },
  customize: { 'x-cli': { action: 'tableViews/customize' } },
  publish: { 'x-cli': { action: 'tableViews/publish' } },
} as const;

/** Reusable errors for this plugin's API routes. */
export const errors: Record<number, ReturnType<typeof apiErrorResponse>> = {
  ...apiErrorResponses,
  404: apiErrorResponse(404),
};
/** Operations that resolve a table and enforce its resource permissions. */
interface TableViewRouteServices {
  readonly service: () => TableViewsService;
  readonly readerOf: (c: Context<Env>) => TableViewReader;
  readonly openTable: (
    c: Context<Env>,
    key: string,
  ) => Promise<RegisteredTableSource>;
  readonly requireCustomize: (
    c: Context<Env>,
    table: RegisteredTableSource,
  ) => Promise<void>;
  readonly requirePublish: (
    c: Context<Env>,
    table: RegisteredTableSource,
  ) => Promise<void>;
  readonly checkConfig: (
    table: RegisteredTableSource,
    config: TableViewConfig,
  ) => void;
  readonly mutate: <T extends TableView | null>(
    c: Context<Env>,
    operation: string,
    input: unknown,
    authorize: () => Promise<void>,
    execute: (service: TableViewsService) => Promise<T>,
  ) => Promise<Response>;
}

export function tableViewRouteServices(
  app: AppPluginApplication,
): TableViewRouteServices {
  const database = app.container.resolve(databaseManagerToken);
  const sources = () => app.container.resolve(tableViewSourcesToken);
  const service = () => new TableViewsService(database.connection());

  const readerOf = (c: Context<Env>): TableViewReader => ({
    app,
    userId: String(c.var.auth!.user.id),
    authz: c.var.authz,
  });

  /** The registered table, after checking the reader may open it. */
  const openTable = async (
    c: Context<Env>,
    key: string,
  ): Promise<RegisteredTableSource> => {
    const table = sources().get(key);
    if (!table) throw tableViewError('TABLE_NOT_FOUND');
    await table.access.canRead(readerOf(c));
    return table;
  };

  const requireCustomize = async (
    c: Context<Env>,
    table: RegisteredTableSource,
  ): Promise<void> => {
    if (!(await table.access.canCustomize(readerOf(c))))
      throw tableViewError('TABLE_VIEW_CUSTOMIZE_DENIED');
  };

  const requirePublish = async (
    c: Context<Env>,
    table: RegisteredTableSource,
  ): Promise<void> => {
    if (!(await table.access.canPublish(readerOf(c))))
      throw tableViewError('TABLE_VIEW_PUBLISH_DENIED');
  };

  const checkConfig = (
    table: RegisteredTableSource,
    config: TableViewConfig,
  ): void => {
    const problem = checkViewQuery(table.source, config);
    if (problem) throw viewQueryError(problem);
  };

  /** Authorizes every request before reading a receipt or opening the write transaction. */
  const mutate = async <T extends TableView | null>(
    c: Context<Env>,
    operation: string,
    input: unknown,
    authorize: () => Promise<void>,
    execute: (service: TableViewsService) => Promise<T>,
  ) => {
    const result = await executeIdempotentMutation<T>({
      connection: database.connection(),
      key: c.req.header('idempotency-key') ?? '',
      principal: `${app.appName}:${c.var.auth!.user.id}`,
      operation,
      input,
      authorize,
      // A replayed answer is given only to someone who may still make the write.
      authorizeReplay: authorize,
      execute: (transaction) => execute(new TableViewsService(transaction)),
    });
    c.header('Idempotency-Replayed', String(result.replayed));
    return c.json({ data: result.data });
  };

  return {
    service,
    readerOf,
    openTable,
    requireCustomize,
    requirePublish,
    checkConfig,
    mutate,
  };
}
/** Reusable SettingsSchema for this plugin's API routes. */
export { SettingsSchema } from './routes/schemas.js';

/** Reusable TableQuery for this plugin's API routes. */
export { TableQuery } from './routes/schemas.js';

/** Reusable Header for this plugin's API routes. */
export { Header } from './routes/schemas.js';

/** Reusable SettingsInput for this plugin's API routes. */
export { SettingsInput } from './routes/schemas.js';

/** Reusable ViewSchema for this plugin's API routes. */
export { ViewSchema } from './routes/schemas.js';

/** Reusable TableView for this plugin's API routes. */
export { type TableView } from '../shared/table-views.js';
