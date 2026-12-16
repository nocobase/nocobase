import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  configItemActions,
  configNodeStatusReaderToken,
  configNotifierToken,
  summarizeConfigNodes,
  type AppConfigAccessor,
} from '@nocobase/app-server/config';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { configSyncToken } from '../tokens.js';
import {
  ConfigItemSchema,
  ConfigListMetaSchema,
  ConfigListQuery,
  ConfigStatusSchema,
  type ConfigItemView,
  type ConfigListMeta,
} from './schemas.js';

/** The first path segment of every route this plugin serves under `/api`, and the `domain` of its errors. */
const CONFIG_NAMESPACE = 'config';
const tags = ['Config'];
const agentOptOut =
  'Application configuration includes deployment details; the built-in Agent does not read it.';

type Config = AppConfigAccessor &
  Required<Pick<AppConfigAccessor, 'items' | 'revisions' | 'status'>>;

/** Node status requires an active store that provides a node status reader. */
function nodeStatusUnavailable(store: string): ApiError {
  return new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'CONFIG_NODE_STATUS_UNAVAILABLE',
    domain: CONFIG_NAMESPACE,
    message:
      store === 'none'
        ? 'Node status requires an enabled configuration store; this application uses no store.'
        : `The "${store}" configuration store does not provide shared node status.`,
    metadata: {
      store,
      hint: 'Read GET /api/config for this instance. Set config.store.type to a store that tracks node status, if one is available.',
    },
  });
}

function asList(value: string | string[] | undefined): readonly string[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

/**
 * `GET /api/config` and `GET /api/config/status`. They only read: a plugin changes its own settings through its own
 * routes with `app.config.update()`. Every signed-in person may read them, as no permission covers them; a key limited
 * to a scope and a service account's key are refused, because neither can be given this access.
 */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();
    // The routes serve every store type, including none; only authentication is required.
    if (!container.has(authenticationToken)) return new Hono();
    const config = app.config as Config;
    /** The database node-sync service, registered only when this plugin's database store registration was selected. */
    const sync = () =>
      container.has(configSyncToken)
        ? container.resolve(configSyncToken)
        : undefined;
    const authentication = container.resolve(authenticationToken);

    router
      .onError(async (error, context) =>
        apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
      )
      .get(
        '/config',
        authentication.required(),
        describeRoute({
          tags,
          summary: 'List the application configuration',
          operationId: 'configGet',
          'x-agent-read-opt-out': agentOptOut,
          ...cliRoute({
            command: 'config items',
            columns: ['path', 'value', 'source', 'status'],
          }),
          description:
            'Lists every configuration leaf with the value the application resolves, where it comes from, its value without the store (`baseValue`), its `status` and the store operations it accepts (`actions`). This API only reads: a setting changes through the routes of the plugin that owns it, or with `nocobase config set`. Secrets and connection credentials are `[redacted]`. `meta.sections` and `meta.namedEntries` describe all registered sections and entry groups, even when empty or filtered out. The list is bounded and not paged; `meta.total` counts the filtered items, `meta.revision.store` is the store revision. Open to every signed-in person; scoped API keys and service-account keys are refused.',
          responses: {
            200: listResponse(ConfigItemSchema, ConfigListMetaSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ConfigListQuery),
        async (context) => {
          const query = context.req.valid('query');
          const sections = asList(query.section);
          const paths = asList(query.path);
          const items = config
            .items()
            .map(({ storeWritable, stored, ...item }): ConfigItemView => ({
              ...item,
              actions: configItemActions({ storeWritable, stored }, true),
            }))
            .filter(
              (item) =>
                (sections.length === 0 ||
                  sections.includes(item.path.split('.')[0])) &&
                (paths.length === 0 ||
                  paths.some(
                    (path) =>
                      item.path === path || item.path.startsWith(`${path}.`),
                  )) &&
                (query.editable === undefined ||
                  item.editable === (query.editable === 'true')) &&
                (query.status === undefined || item.status === query.status),
            );
          const status = config.status();
          return context.json({
            data: items,
            meta: {
              total: items.length,
              revision: config.revisions(),
              sections: config.sectionMetadata?.() ?? [],
              namedEntries: config.namedEntries?.() ?? [],
              status: {
                store: {
                  ...status.store,
                  sealed:
                    container.has(secretsServiceToken) &&
                    container.resolve(secretsServiceToken).ready,
                },
                pendingRestart: status.pendingRestart,
                pendingRestartAll: status.pendingRestartAll,
                // Issue messages pass the configuration's redaction; the issue's fix is left out.
                errors: status.errors.map(({ path, message }) => ({
                  path,
                  message,
                })),
                warnings: status.warnings,
              },
            } satisfies ConfigListMeta,
          });
        },
      )
      .get(
        '/config/status',
        authentication.required(),
        describeRoute({
          tags,
          summary: 'Report the configuration state of every instance',
          operationId: 'configStatus',
          'x-agent-read-opt-out': agentOptOut,
          ...cliRoute({
            command: 'config nodes',
          }),
          description:
            'Summarizes the node status of every instance: how many instances are online, run the latest store revision, wait for a restart or report errors, whether their deployment or environment layers differ, and a warning when several instances run with a notifier that reaches only its own process. Requires an active store that provides node status (such as `database`). Open to every signed-in person; scoped API keys and service-account keys are refused.',
          responses: {
            200: dataResponse(ConfigStatusSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The application uses no store or a store that keeps no node status (`CONFIG_NODE_STATUS_UNAVAILABLE`).',
            ),
          },
        }),
        async (context) => {
          const service = sync();
          if (service) return context.json({ data: await service.status() });
          const storeName = config.status().store.name;
          if (
            storeName === 'none' ||
            !container.has(configNodeStatusReaderToken)
          )
            throw nodeStatusUnavailable(storeName);
          const reader = container.resolve(configNodeStatusReaderToken);
          const notifier = container.has(configNotifierToken)
            ? container.resolve(configNotifierToken)
            : { adapter: 'inProcess', sharing: 'local' as const };
          return context.json({
            data: summarizeConfigNodes({
              storeRevision: await reader.storeRevision(),
              nodes: await reader.nodes(),
              notifier: {
                adapter: notifier.adapter,
                sharing: notifier.sharing,
              },
            }),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
