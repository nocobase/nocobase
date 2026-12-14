import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  AppConfigInvalidError,
  AppConfigRevisionConflictError,
  configItemActions,
  configNodeOfflineAfterMs,
  configNodeStatusReaderToken,
  configStoreHints,
  configStoreRegistryToken,
  type ConfigStoreHints,
  configNotifierToken,
  restartOrchestratorToken,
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
import { describeAudit } from '@nocobase/audit';
import { ConfigStoreError } from '@nocobase/config';
import { Hono, type Context } from 'hono';

import {
  CONFIG_NAMESPACE,
  configAccess,
  type ConfigAccessAction,
} from '../../shared/access.js';
import { ConfigRestartError, requestConfigRestart } from '../sync.js';
import { configSyncToken } from '../tokens.js';
import {
  ConfigItemSchema,
  ConfigListMetaSchema,
  ConfigListQuery,
  ConfigRestartBody,
  ConfigRestartSchema,
  ConfigStatusSchema,
  ConfigUpdateBody,
  ConfigUpdateSchema,
  type ConfigItemView,
  type ConfigListMeta,
} from './schemas.js';

const tags = ['Config'];
const agentOptOut =
  'Application configuration includes deployment details; the built-in Agent does not read it unless an administrator grants it through an API key.';

/** Errors the configuration store reports about the request itself. */
const inputReasons = new Set([
  'CONFIG_PATH_NOT_WRITABLE',
  'CONFIG_PATH_INVALID',
  'CONFIG_TYPE_MISMATCH',
  'CONFIG_VALUE_NOT_LEAF',
  'CONFIG_VALUE_TOO_LARGE',
  'CONFIG_SECRET_REQUIRES_SEALED_STORE',
  'CONFIG_STORE_FULL',
  'CONFIG_STORE_DISABLED',
]);

/**
 * Translates the configuration's own errors to the standard error body; anything else goes to `apiErrorHandler`.
 * `current` is the store revision a conflict reports when the error does not carry the one it was refused against.
 */
export function configApiError(
  error: unknown,
  current?: string,
  hints: ConfigStoreHints = configStoreHints(),
  showPath: (path: string) => string = (path) => path,
): ApiError | undefined {
  const fail = (
    status: ConstructorParameters<typeof ApiError>[0]['status'],
    reason: string,
    message: string,
    metadata?: Record<string, unknown>,
  ) =>
    new ApiError({
      status,
      reason,
      domain: CONFIG_NAMESPACE,
      message,
      ...(metadata ? { metadata } : {}),
    });
  const publicPaths = <T extends { path: string }>(
    paths: readonly T[],
  ): T[] => {
    const shown = paths.map((entry) => ({
      ...entry,
      path: showPath(entry.path),
    }));
    return [
      ...new Map(shown.map((entry) => [JSON.stringify(entry), entry])).values(),
    ];
  };
  if (error instanceof AppConfigInvalidError)
    return fail(
      'INVALID_ARGUMENT',
      'CONFIG_INVALID',
      'The changed configuration does not pass its validation.',
      {
        paths: publicPaths(
          error.issues
            .filter((issue) => issue.level === 'error')
            .map(({ path, message, fix }) => ({
              path,
              reason: 'invalid',
              message,
              ...(fix === undefined ? {} : { fix }),
            })),
        ),
        hint: 'Correct the listed paths and submit the changes again with dryRun first.',
      },
    );
  if (error instanceof ConfigRestartError)
    return error.code === 'CONFIG_RESTART_UNAVAILABLE'
      ? fail('FAILED_PRECONDITION', error.code, error.message, {
          hint: 'Restart every application instance by hand, for example through your process manager.',
        })
      : fail('ABORTED', error.code, error.message, {
          hint: 'Nothing waits for a restart. Pass force: true to restart anyway.',
        });
  if (!(error instanceof ConfigStoreError)) return undefined;
  if (error.code === 'CONFIG_REVISION_CONFLICT')
    return fail('ABORTED', error.code, error.message, {
      current:
        error instanceof AppConfigRevisionConflictError
          ? error.current
          : current,
      hint: 'Read GET /api/config again and resubmit against revision.store.',
    });
  if (error.code === 'CONFIG_STORE_UNAVAILABLE')
    return fail(
      'UNAVAILABLE',
      error.code,
      'The configuration store is unavailable.',
      {
        hint: `${hints.unavailable} To edit config.yml offline, use nocobase config set --target file.`,
      },
    );
  if (inputReasons.has(error.code)) {
    const details = Array.isArray(error.details)
      ? error.details
      : error.details
        ? [error.details]
        : [];
    const paths = publicPaths(
      details.map((detail: { path: string; reason?: string }) => ({
        path: detail.path,
        reason: detail.reason ?? error.code,
        ...(detail.reason && detail.reason !== error.code
          ? { readonlyReason: detail.reason }
          : {}),
      })),
    );
    return fail(
      error.code === 'CONFIG_STORE_DISABLED'
        ? 'FAILED_PRECONDITION'
        : 'INVALID_ARGUMENT',
      error.code,
      error.message,
      {
        paths,
        hint:
          error.code === 'CONFIG_STORE_DISABLED'
            ? `${hints.disabled} To edit config.yml offline, use nocobase config set --target file.`
            : error.code === 'CONFIG_SECRET_REQUIRES_SEALED_STORE'
              ? 'Configure secrets.keys or switch to a configuration store that supports sealing secrets.'
              : error.code === 'CONFIG_PATH_NOT_WRITABLE' && paths.length
                ? paths
                    .map(
                      ({ path, reason }) =>
                        `Path ${path} is not writable in the runtime store (${reason}).`,
                    )
                    .join(' ') +
                  ' To edit config.yml, use nocobase config set --target file.'
                : 'Read the items with GET /api/config; only items whose actions include set can be written.',
      },
    );
  }
  return fail('FAILED_PRECONDITION', error.code, error.message);
}

type Config = AppConfigAccessor &
  Required<
    Pick<
      AppConfigAccessor,
      'items' | 'revisions' | 'status' | 'update' | 'recordAudit'
    >
  >;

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

const allow =
  (action: ConfigAccessAction) =>
  async <E extends AuthorizationEnv>(
    context: Context<E>,
    next: () => Promise<void>,
  ): Promise<void> => {
    await authzOf(context).require(configAccess(action));
    await next();
  };

function authzOf<E extends AuthorizationEnv>(
  context: Context<E>,
): AuthorizationEnv['Variables']['authz'] {
  return (context.var as AuthorizationEnv['Variables']).authz;
}

function asList(value: string | string[] | undefined): readonly string[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

function actor<E extends AuthorizationEnv>(
  context: Context<E>,
): string | undefined {
  return authzOf(context).identity.principal.id;
}

/** `GET`, `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();
    // The routes serve every store type, including none; only authentication and authorization are required.
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const config = app.config as Config;
    /** The database node-sync service, registered only when this plugin's database store registration was selected. */
    const sync = () =>
      container.has(configSyncToken)
        ? container.resolve(configSyncToken)
        : undefined;
    const readOnlineNodes = async () => {
      if (!container.has(configNodeStatusReaderToken)) return [];
      const now = Date.now();
      return (
        await container.resolve(configNodeStatusReaderToken).nodes()
      ).filter(
        (node) =>
          now - new Date(node.heartbeatAt).getTime() <=
          configNodeOfflineAfterMs,
      );
    };
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);

    router
      .onError(async (error, context) => {
        // A conflict the store itself detected during the write carries no revision; read the authoritative one when available.
        const current =
          error instanceof ConfigStoreError &&
          error.code === 'CONFIG_REVISION_CONFLICT' &&
          !(error instanceof AppConfigRevisionConflictError) &&
          container.has(configNodeStatusReaderToken)
            ? await container
                .resolve(configNodeStatusReaderToken)
                .storeRevision()
                .catch(() => undefined)
            : undefined;
        const translated = configApiError(
          error,
          current,
          configStoreHints(
            config,
            container.resolveIfCreated(configStoreRegistryToken),
          ),
          (path) => config.publicPath?.(path) ?? path,
        );
        return apiErrorHandler(translated ?? error, context);
      })
      .get(
        '/config',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        allow('read'),
        describeRoute({
          tags,
          summary: 'List the application configuration',
          operationId: 'configGet',
          'x-agent-read-opt-out': agentOptOut,
          ...cliRoute({
            command: 'config items',
            action: 'config.application/read',
            columns: ['path', 'value', 'source', 'status'],
          }),
          description:
            'Lists every configuration leaf with the value the application resolves, where it comes from, its value without the store (`baseValue`), its `status` and the store operations the caller may perform (`actions`). Secrets and connection credentials are `[redacted]`. `meta.sections` and `meta.namedEntries` describe all registered sections and entry groups, even when empty or filtered out. The list is bounded and not paged; `meta.total` counts the filtered items, `meta.revision.store` is the revision to pass as `expectedRevision`. Requires `resource:config.application` `read`; without `manage`, every item is read-only with `readonlyReason: noPermission`.',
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
          const canUpdate = await context
            .get('authz')
            .can(configAccess('manage'));
          const items = config
            .items()
            .map(
              ({
                storeWritable,
                stored,
                readonlyReason,
                ...item
              }): ConfigItemView => {
                // Without manage permission nothing is writable for this caller, whatever else would also stop it.
                const reason = canUpdate ? readonlyReason : 'noPermission';
                return {
                  ...item,
                  editable: item.editable && canUpdate,
                  ...(reason ? { readonlyReason: reason } : {}),
                  actions: configItemActions(
                    { storeWritable, stored },
                    canUpdate,
                  ),
                };
              },
            )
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
              namedEntries: (config.namedEntries?.() ?? []).map((group) =>
                canUpdate
                  ? group
                  : {
                      ...group,
                      writable: false,
                      readonlyReason: 'noPermission' as const,
                    },
              ),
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
      .patch(
        '/config',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        // The configuration records config.update itself, once per committed write and never for a dry run.
        describeAudit(false),
        allow('manage'),
        describeRoute({
          tags,
          summary: 'Change the application configuration',
          operationId: 'configUpdate',
          ...cliRoute({
            command: 'config update',
            action: 'config.application/manage',
          }),
          description:
            'Writes up to 100 changes to the configuration store in one revision, or previews them with `dryRun`. A `set` whose value is `[redacted]` leaves that secret unchanged. Set a declared named entry as a complete object to replace its variant. Unset the entry to remove all its stored fields and restore deployment values. Read `takesEffect` in the result: only `now` means the running instance uses the new values; `shadowed` means a higher layer, such as an environment variable named in `hint`, keeps its value. Other instances apply the change when notified, or at their next poll. Requires `resource:config.application` `manage`.',
          responses: {
            200: dataResponse(ConfigUpdateSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A path is read-only or a value is invalid (`metadata.paths`, including validation messages and available fixes), or the store is disabled (`CONFIG_STORE_DISABLED`).',
            ),
            409: apiErrorResponse(
              409,
              'The store changed since `expectedRevision` (`CONFIG_REVISION_CONFLICT`); `metadata.current` is the current revision.',
            ),
            503: apiErrorResponse(
              503,
              'The configuration store cannot be reached (`CONFIG_STORE_UNAVAILABLE`).',
            ),
          },
        }),
        apiValidator('json', ConfigUpdateBody),
        async (context) => {
          const { changes, expectedRevision, dryRun } =
            context.req.valid('json');
          const result = await config.update(
            changes.map((change) =>
              change.op === 'set'
                ? {
                    op: 'set' as const,
                    path: change.path,
                    value: change.value as never,
                  }
                : { op: 'unset' as const, path: change.path },
            ),
            { expectedRevision, dryRun, actor: actor(context) },
          );
          const { changed, ...rest } = result;
          return context.json({
            data: {
              ...rest,
              changed: changed.length > 0,
              changedPaths: changed,
            },
          });
        },
      )
      .get(
        '/config/status',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        allow('read'),
        describeRoute({
          tags,
          summary: 'Report the configuration state of every instance',
          operationId: 'configStatus',
          'x-agent-read-opt-out': agentOptOut,
          ...cliRoute({
            command: 'config nodes',
            action: 'config.application/read',
          }),
          description:
            'Summarizes the node status of every instance: how many instances are online, run the latest store revision, wait for a restart or report errors, whether their deployment or environment layers differ, and a warning when several instances run with a notifier that reaches only its own process. Requires an active store that provides node status (such as `database`) and `resource:config.application` `read`.',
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
      )
      .post(
        '/config/restart',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        // The configuration records config.restart with its scope and paths.
        describeAudit(false),
        allow('manage'),
        describeRoute({
          tags,
          summary: 'Restart instances for settings waiting for a restart',
          operationId: 'configRestart',
          ...cliRoute({
            command: 'config restart',
            action: 'config.application/manage',
          }),
          description:
            "Asks the registered restart orchestrator, such as the Host, to restart instances and answers `202` once it accepted. `auto` restarts all instances when a waiting setting needs it and one at a time otherwise. Without a store that tracks node status, only this instance's waiting settings count. Without an orchestrator, restart the instances by hand. Requires `resource:config.application` `manage`.",
          responses: {
            202: dataResponse(ConfigRestartSchema, 'Restart requested.'),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'No restart orchestrator is registered (`CONFIG_RESTART_UNAVAILABLE`); restart the instances by hand.',
            ),
            409: apiErrorResponse(
              409,
              'No setting waits for a restart (`CONFIG_RESTART_NOT_NEEDED`); pass `force` to restart anyway.',
            ),
          },
        }),
        apiValidator('json', ConfigRestartBody),
        async (context) => {
          const body = context.req.valid('json');
          const request = { ...body, actor: actor(context) };
          const service = sync();
          const data = service
            ? await service.restart(request)
            : await requestConfigRestart(
                {
                  config,
                  orchestrator: container.has(restartOrchestratorToken)
                    ? container.resolve(restartOrchestratorToken)
                    : undefined,
                  nodes: await readOnlineNodes(),
                },
                request,
              );
          return context.json({ data }, 202);
        },
      );
    return new Hono().route('/', router);
  });

export default route;
