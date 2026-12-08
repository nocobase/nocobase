import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  type AppApiRouteContribution,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';

import {
  checkViewQuery,
  type TableView,
  type TableViewConfig,
} from '../../shared/table-views.js';
import {
  TableViewsService,
  tableViewError,
  type RegisteredTableSource,
  type TableViewReader,
} from '../providers/table-views.js';
import { viewQueryError } from '../query.js';
import { tableViewSourcesToken } from '../tokens.js';
import {
  Header,
  SettingsInput,
  SettingsSchema,
  TableQuery,
  ViewSchema,
} from './schemas.js';

type Env = AuthEnv & AuthorizationEnv;

/**
 * The business action of each operation, for the command line and the quality seed: reading a table's settings,
 * writing one's own, and changing everyone's default.
 */
const ACTIONS = {
  read: { 'x-cli': { action: 'tableViews/read' } },
  customize: { 'x-cli': { action: 'tableViews/customize' } },
  publish: { 'x-cli': { action: 'tableViews/publish' } },
} as const;

const errors = { ...apiErrorResponses, 404: apiErrorResponse(404) };

/**
 * Table settings. Every path requires a signed-in person and a registered table they may read (`canRead`, 403
 * otherwise; an unknown table is 404). A person's own settings require the table's customize permission, everyone's
 * default its publish permission (403 otherwise). Conditions and sort in a saved configuration must be on the table's
 * allow list (400 `TABLE_VIEW_FIELD_NOT_ALLOWED`).
 */
const tableViewsRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono<Env>();
    router.onError(apiErrorHandler);
    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    const database = app.container.resolve(databaseManagerToken);
    const sources = () => app.container.resolve(tableViewSourcesToken);
    const service = () => new TableViewsService(database.connection());

    for (const path of ['/tableViewSettings', '/tableViewDefaults'])
      router.use(
        path,
        auth.required(),
        authz.middleware(),
        bodyLimit({ maxSize: 64 * 1024 }),
      );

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

    router.get(
      '/tableViewSettings',
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsGetSettings',
        ...ACTIONS.read,
        summary: "Read the signed-in person's table settings",
        description:
          "Requires authentication and access to the table. Returns the requester's own table settings, the setting made everyone's default, and whether they may change their settings (customize) and everyone's default (publish).",
        responses: { 200: dataResponse(SettingsSchema), ...errors },
      }),
      apiValidator('query', TableQuery),
      async (c) => {
        const table = await openTable(c, c.req.valid('query').table);
        const reader = readerOf(c);
        const [canCustomize, canPublish] = await Promise.all([
          table.access.canCustomize(reader),
          table.access.canPublish(reader),
        ]);
        return c.json({
          data: await service().settings(table.source, reader.userId, {
            canCustomize,
            canPublish,
          }),
        });
      },
    );

    router.put(
      '/tableViewSettings',
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsSaveSettings',
        ...ACTIONS.customize,
        summary: "Save the signed-in person's table settings",
        description:
          "Requires an Idempotency-Key, access to the table and its customize permission. Creates or replaces the requester's one set of settings of the table (columns, widths, frozen columns, sort, default conditions, row height and rows per page); nobody else is affected. Conditions and sort must be on the table's allow list.",
        responses: { 200: dataResponse(ViewSchema), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('json', SettingsInput),
      async (c) => {
        const input = c.req.valid('json');
        const userId = String(c.var.auth!.user.id);
        return mutate(
          c,
          `tableViewSettings/${input.table}/save`,
          input,
          async () => {
            const table = await openTable(c, input.table);
            await requireCustomize(c, table);
            checkConfig(table, input.config);
          },
          (s) => s.saveSettings(input.table, userId, input.config),
        );
      },
    );

    router.delete(
      '/tableViewSettings',
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsResetSettings',
        ...ACTIONS.customize,
        summary: "Clear the signed-in person's table settings",
        description:
          "Requires an Idempotency-Key, access to the table and its customize permission. Deletes the requester's settings, so the table's default applies to them again. Answers the deleted settings, or null when there were none.",
        responses: { 200: dataResponse(ViewSchema.nullable()), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('query', TableQuery),
      async (c) => {
        const { table: key } = c.req.valid('query');
        const userId = String(c.var.auth!.user.id);
        return mutate<TableView | null>(
          c,
          `tableViewSettings/${key}/reset`,
          { table: key },
          async () => {
            const table = await openTable(c, key);
            await requireCustomize(c, table);
          },
          (s) => s.resetSettings(key, userId),
        );
      },
    );

    router.put(
      '/tableViewDefaults',
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsSaveDefault',
        ...ACTIONS.publish,
        summary: "Make a setting everyone's default on a table",
        description:
          'Requires an Idempotency-Key, access to the table and its publish permission. Everyone without settings of their own then opens the table with this configuration; people with their own settings are not affected. A table has at most one such default; saving again replaces it.',
        responses: { 200: dataResponse(ViewSchema), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('json', SettingsInput),
      async (c) => {
        const input = c.req.valid('json');
        return mutate(
          c,
          `tableViewDefaults/${input.table}/save`,
          input,
          async () => {
            const table = await openTable(c, input.table);
            await requirePublish(c, table);
            checkConfig(table, input.config);
          },
          (s) => s.saveTableDefault(input.table, input.config),
        );
      },
    );

    router.delete(
      '/tableViewDefaults',
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsResetDefault',
        ...ACTIONS.publish,
        summary: "Restore the table's own default",
        description:
          "Requires an Idempotency-Key, access to the table and its publish permission. Deletes the setting made everyone's default, so people without settings of their own see the table as the application defines it. Answers the deleted default, or null when there was none.",
        responses: { 200: dataResponse(ViewSchema.nullable()), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('query', TableQuery),
      async (c) => {
        const { table: key } = c.req.valid('query');
        return mutate<TableView | null>(
          c,
          `tableViewDefaults/${key}/reset`,
          { table: key },
          async () => {
            const table = await openTable(c, key);
            await requirePublish(c, table);
          },
          (s) => s.resetTableDefault(key),
        );
      },
    );

    return new Hono().onError(apiErrorHandler).route('/', router);
  });

export default tableViewsRoutes;
