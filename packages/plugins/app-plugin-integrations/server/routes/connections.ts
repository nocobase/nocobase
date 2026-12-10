import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { INTEGRATIONS_DOMAIN, INTEGRATIONS_SETTINGS } from '../constants.js';
import { isConnectionsError } from '../errors.js';
import type {
  ConnectionRunRecord,
  DefaultConnectionsService,
} from '../services/connections.js';
import type { IntegrationsConfigService } from '../services/integrations-config.js';
import type {
  ConnectionRecord,
  IntegrationDefinition,
  IntegrationRegistry,
} from '../tokens.js';
import {
  ConnectionParams,
  IntegrationSchema,
  ConnectionRunOutcomeSchema,
  ConnectionRunSchema,
  ConnectionSchema,
  ConnectionWebhookSchema,
  CreateConnectionInput,
  ListConnectionsQuery,
  ListRunsQuery,
  RunsPageMeta,
  UpdateConnectionInput,
  WebhookReceiptSchema,
  type ConnectionRunView,
  type ConnectionView,
  type IntegrationView,
} from './schemas.js';

export interface ConnectionsRoutesOptions {
  /** The session check: `Auth.required()`. */
  readonly authenticate: MiddlewareHandler;
  /** The authorization middleware, which sets `authz` on the context. */
  readonly authorization: MiddlewareHandler;
  readonly service: DefaultConnectionsService;
  readonly integrations: IntegrationRegistry;
  /** Writes the connections of integrations that keep their settings in the application configuration. */
  readonly config: IntegrationsConfigService;
  /** The application's public base path, such as `/main`, for the webhook address an integration is given. */
  readonly publicBasePath: () => string;
}

const tags = ['Integrations'];
/** The largest webhook body the inbox stores. */
const MAX_WEBHOOK_BYTES = 1024 * 1024;

const iso = (date: Date | null) => (date ? date.toISOString() : null);

function runView(run: ConnectionRunRecord): ConnectionRunView {
  return {
    id: run.id,
    kind: run.kind,
    state: run.state,
    startedAt: run.startedAt.toISOString(),
    finishedAt: iso(run.finishedAt),
    error: run.error,
    counts: run.counts ? { ...run.counts } : null,
  };
}

/** Maps the service's refusals to API errors; anything else is a server failure. */
function apiError(error: unknown): unknown {
  if (!isConnectionsError(error)) return error;
  const base = {
    reason: error.code,
    domain: INTEGRATIONS_DOMAIN,
    message: error.message,
    ...(error.details ? { metadata: error.details } : {}),
  };
  switch (error.code) {
    case 'CONNECTION_NOT_FOUND':
    case 'WEBHOOK_NOT_SUPPORTED':
      return new ApiError({ status: 'NOT_FOUND', ...base });
    case 'CONNECTION_ALREADY_EXISTS':
    case 'NAME_TAKEN':
      return new ApiError({ status: 'ALREADY_EXISTS', ...base });
    case 'UNKNOWN_INTEGRATION':
    case 'INVALID_SETTINGS':
    case 'INVALID_CONFIG':
    case 'INVALID_NAME':
    case 'NAME_IMMUTABLE':
    case 'UNKNOWN_SECRET_FIELD':
    case 'UNKNOWN_CAPABILITY':
      return new ApiError({ status: 'INVALID_ARGUMENT', ...base });
    case 'SECRETS_NOT_CONFIGURED':
    case 'SECRET_UNAVAILABLE':
    case 'TEST_NOT_SUPPORTED':
      return new ApiError({ status: 'FAILED_PRECONDITION', ...base });
    case 'WEBHOOK_REFUSED':
      return new ApiError({ status: 'UNAUTHENTICATED', ...base });
  }
}

async function mapped<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw apiError(error);
  }
}

/**
 * The settings API over connections, behind the `integrations` settings item (`read` to see, `manage` to change and
 * test), and the public webhook each integration verifies on its own.
 */
export function createConnectionsRoutes(
  options: ConnectionsRoutesOptions,
): Hono<AuthorizationEnv> {
  const {
    authenticate,
    authorization,
    service,
    integrations,
    config,
    publicBasePath,
  } = options;
  const routes = new Hono<AuthorizationEnv>();

  const gate = (action: 'read' | 'manage') =>
    createMiddleware<AuthorizationEnv>(async (context, next) => {
      await context.get('authz').require({
        resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
        action,
      });
      await next();
    });
  const read = [authenticate, authorization, gate('read')] as const;
  const manage = [authenticate, authorization, gate('manage')] as const;

  /** How many records depend on each of these connections, for those whose integration counts them. */
  const usageOf = async (
    records: readonly ConnectionRecord[],
  ): Promise<ReadonlyMap<string, number>> => {
    const counts = new Map<string, number>();
    const byIntegration = new Map<string, ConnectionRecord[]>();
    for (const record of records)
      byIntegration.set(record.integration, [
        ...(byIntegration.get(record.integration) ?? []),
        record,
      ]);
    for (const [id, items] of byIntegration) {
      const definition = integrations.get(id);
      if (!definition?.usage) continue;
      const usage = await config.usage(
        definition,
        items.map((item) => item.name),
      );
      for (const item of items) counts.set(item.id, usage[item.name] ?? 0);
    }
    return counts;
  };

  const view = async (
    record: ConnectionRecord,
    usage?: ReadonlyMap<string, number>,
  ): Promise<ConnectionView> => ({
    id: record.id,
    integration: record.integration,
    name: record.name,
    enabled: record.enabled,
    settings: { ...record.settings },
    identity: record.identity ? { ...record.identity } : null,
    capabilities: [...record.capabilities],
    capabilityChecks: record.capabilityChecks
      ? Object.fromEntries(
          Object.entries(record.capabilityChecks).map(([id, check]) => [
            id,
            {
              state: check.state,
              ...(check.missing ? { missing: [...check.missing] } : {}),
            },
          ]),
        )
      : null,
    state: record.state,
    lastError: record.lastError,
    checkedAt: iso(record.checkedAt),
    failures: record.failures,
    pausedUntil: iso(record.pausedUntil),
    secretsSet: [...(await service.secretsSet(record.id))],
    integrationRegistered: Boolean(integrations.get(record.integration)),
    usage: (usage ?? (await usageOf([record]))).get(record.id) ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });

  const integrationView = async (
    integration: IntegrationDefinition,
    origin: string,
  ): Promise<IntegrationView> => {
    const entries = config.staticEntries(integration);
    const usage = await config.usage(
      integration,
      entries.map((entry) => entry.name),
    );
    // Not settings: the secrets, the fixed values, and whether the entry is enabled, which the page shows as its state.
    const hidden = new Set([
      ...integration.secretFields,
      ...Object.keys(integration.config?.fixed ?? {}),
      'enabled',
    ]);
    return {
      id: integration.id,
      family: integration.family ?? null,
      secretFields: [...integration.secretFields],
      capabilities: (integration.capabilities ?? []).map((capability) => ({
        id: capability.id,
        default: capability.default !== false,
      })),
      webhook: Boolean(integration.webhook),
      longLived: integration.start !== undefined,
      testable: integration.test !== undefined,
      context: integration.clientContext
        ? { ...(await integration.clientContext({ origin })) }
        : null,
      config: integration.config
        ? {
            path: integration.config.path,
            entries: integration.config.entries ?? 'single',
            defaultName:
              integration.config.defaultName ??
              (integration.config.entries === 'named' ? null : integration.id),
            applied: config.attached,
            staticEntries: entries.map((entry) => ({
              name: entry.name,
              source: entry.source,
              enabled: entry.value.enabled !== false,
              // Secret fields are named, never answered.
              settings: Object.fromEntries(
                Object.entries(entry.value).filter(([key]) => !hidden.has(key)),
              ),
              secretsSet: integration.secretFields.filter(
                (field) => entry.value[field] !== undefined,
              ),
              usage: integration.usage ? (usage[entry.name] ?? 0) : null,
            })),
            environmentLocks: config
              .environmentLocks(integration)
              .map((lock) => ({ ...lock })),
          }
        : null,
    };
  };

  const found = async (connectionId: string): Promise<ConnectionRecord> => {
    const record = await service.get(connectionId);
    if (!record)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'CONNECTION_NOT_FOUND',
        domain: INTEGRATIONS_DOMAIN,
        message: `Connection ${connectionId} was not found.`,
      });
    return record;
  };

  routes.get(
    '/integrations/connections',
    ...read,
    describeRoute({
      tags,
      summary: 'List connections',
      operationId: 'integrationsListConnections',
      description: 'Requires the `integrations` settings item `read`.',
      responses: {
        '200': listResponse(ConnectionSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListConnectionsQuery),
    async (context) => {
      const { integration } = context.req.valid('query');
      const records = await service.list(integration);
      const usage = await usageOf(records);
      const data = await Promise.all(
        records.map((record) => view(record, usage)),
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.get(
    '/integrations',
    ...read,
    describeRoute({
      tags,
      summary: 'List connection integrations',
      operationId: 'integrationsListIntegrations',
      description:
        'The integrations registered in this application. Requires the `integrations` settings item `read`.',
      responses: {
        '200': listResponse(IntegrationSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const data = await Promise.all(
        integrations
          .list()
          .map((integration) =>
            integrationView(integration, new URL(context.req.url).origin),
          ),
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.post(
    '/integrations/connections',
    ...manage,
    describeRoute({
      tags,
      summary: 'Create a connection',
      operationId: 'integrationsCreateConnection',
      description:
        'Validates the settings with the integration and seals the secrets. Requires the `integrations` settings item `manage`.',
      responses: {
        '201': dataResponse(ConnectionSchema),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'An unknown integration, settings the integration or the application configuration refuses (`INVALID_SETTINGS`, `INVALID_CONFIG`, with the problems by field in `metadata.issues`), a name that is not a configuration key (`INVALID_NAME`), an unknown secret field, or no secret keys configured.',
        ),
        '409': apiErrorResponse(
          409,
          'The id, or the name of a configuration entry, is taken (`NAME_TAKEN`).',
        ),
      },
    }),
    apiValidator('json', CreateConnectionInput),
    async (context) => {
      const input = context.req.valid('json');
      const record = await mapped(() => config.create(input));
      return context.json({ data: await view(record) }, 201);
    },
  );

  routes.get(
    '/integrations/connections/:connectionId',
    ...read,
    describeRoute({
      tags,
      summary: 'Get a connection',
      operationId: 'integrationsGetConnection',
      description: 'Requires the `integrations` settings item `read`.',
      responses: {
        '200': dataResponse(ConnectionSchema),
        ...apiErrorResponses,
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      return context.json({ data: await view(await found(connectionId)) });
    },
  );

  routes.patch(
    '/integrations/connections/:connectionId',
    ...manage,
    describeRoute({
      tags,
      summary: 'Update a connection',
      operationId: 'integrationsUpdateConnection',
      description:
        'Changes what is given; a secret field left out keeps its value. Requires the `integrations` settings item `manage`.',
      responses: {
        '200': dataResponse(ConnectionSchema),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'Settings the integration or the application configuration refuses (`INVALID_SETTINGS`, `INVALID_CONFIG`), a changed name of a configuration entry (`NAME_IMMUTABLE`), an unknown secret field, or secrets that cannot be sealed or opened.',
        ),
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    apiValidator('json', UpdateConnectionInput),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      const input = context.req.valid('json');
      const record = await mapped(() => config.update(connectionId, input));
      return context.json({ data: await view(record) });
    },
  );

  routes.delete(
    '/integrations/connections/:connectionId',
    ...manage,
    describeRoute({
      tags,
      summary: 'Delete a connection',
      operationId: 'integrationsDeleteConnection',
      description:
        'Removes the connection with its runs and inbox. Requires the `integrations` settings item `manage`.',
      responses: {
        '204': emptyResponse(),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'The application configuration refuses itself without the entry (`INVALID_CONFIG`).',
        ),
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      await found(connectionId);
      await mapped(() => config.remove(connectionId));
      return context.body(null, 204);
    },
  );

  routes.post(
    '/integrations/connections/:connectionId/test',
    ...manage,
    describeRoute({
      tags,
      summary: 'Test a connection',
      operationId: 'integrationsTestConnection',
      description:
        'Checks the credentials with the integration, records the test as a run and keeps the identity it found. A failed test is answered 200 with state `failed`. Requires the `integrations` settings item `manage`.',
      responses: {
        '200': dataResponse(ConnectionRunOutcomeSchema),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'The integration has nothing to test (`TEST_NOT_SUPPORTED`), or the secrets cannot be opened.',
        ),
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      await found(connectionId);
      const outcome = await mapped(() => service.test(connectionId));
      return context.json({
        data: {
          state: outcome.state,
          runId: outcome.runId,
          error: outcome.error ?? null,
          connection: await view(await found(connectionId)),
        },
      });
    },
  );

  routes.get(
    '/integrations/connections/:connectionId/runs',
    ...read,
    describeRoute({
      tags,
      summary: 'List the runs of a connection',
      operationId: 'integrationsListRuns',
      description:
        'A page of runs, the most recent first, tests left out: the connection itself says how its last test went. Requires the `integrations` settings item `read`.',
      responses: {
        '200': listResponse(ConnectionRunSchema, RunsPageMeta),
        ...apiErrorResponses,
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    apiValidator('query', ListRunsQuery),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      const { page, pageSize } = context.req.valid('query');
      await found(connectionId);
      // What ran on its own; a test is someone checking the connection, which its state already shows.
      const exceptKinds = ['test'];
      const [runs, total] = await Promise.all([
        service.runs(connectionId, pageSize, {
          exceptKinds,
          offset: (page - 1) * pageSize,
        }),
        service.countRuns(connectionId, { exceptKinds }),
      ]);
      return context.json({
        data: runs.map(runView),
        meta: { page, pageSize, total },
      });
    },
  );

  routes.get(
    '/integrations/connections/:connectionId/webhook',
    ...read,
    describeRoute({
      tags,
      summary: 'Read the webhook of a connection',
      operationId: 'integrationsReadWebhook',
      description:
        'The address to give the integration, when the inbox last received for this connection, and how many events wait or failed. Requires the `integrations` settings item `read`.',
      responses: {
        '200': dataResponse(ConnectionWebhookSchema),
        ...apiErrorResponses,
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      const record = await found(connectionId);
      const inbox = await service.inbox(connectionId);
      return context.json({
        data: {
          supported: Boolean(integrations.get(record.integration)?.webhook),
          path: `${publicBasePath()}/api/integrations/connections/${encodeURIComponent(connectionId)}/webhook`,
          lastReceivedAt: iso(inbox.lastReceivedAt),
          pending: inbox.pending,
          failed: inbox.failed,
          lastError: inbox.lastError,
        },
      });
    },
  );

  // Public: the integration's own verification (signature, timestamp or one-time state) is the boundary.
  routes.post(
    '/integrations/connections/:connectionId/webhook',
    describeRoute({
      tags,
      summary: 'Receive a webhook for a connection',
      operationId: 'integrationsReceiveWebhook',
      description:
        'Reached without a credential: the integration verifies the request, then it is stored and answered at once and handled later from the inbox. A redelivered event is stored once. An integration may answer with its own body, such as a URL verification challenge.',
      security: [],
      responses: {
        '200': dataResponse(WebhookReceiptSchema),
        '401': apiErrorResponse(401, 'The integration refused the request.'),
        '404': apiErrorResponse(
          404,
          'No enabled connection, or its integration takes no webhooks.',
        ),
        '413': apiErrorResponse(413, 'The body is larger than 1 MiB.'),
        '500': apiErrorResponse(500),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      const tooLarge = () =>
        new ApiError({
          status: 'RESOURCE_EXHAUSTED',
          httpStatus: 413,
          reason: 'WEBHOOK_TOO_LARGE',
          domain: INTEGRATIONS_DOMAIN,
          message: 'The webhook body is larger than 1 MiB.',
        });
      if (Number(context.req.header('content-length') ?? 0) > MAX_WEBHOOK_BYTES)
        throw tooLarge();
      const body = await context.req.text();
      if (Buffer.byteLength(body) > MAX_WEBHOOK_BYTES) throw tooLarge();
      const receipt = await mapped(() =>
        service.receive(connectionId, {
          headers: context.req.header(),
          body,
          url: context.req.url,
        }),
      );
      if (receipt.respond) {
        const status = (receipt.respond.status ?? 200) as 200;
        const answer = receipt.respond.body;
        return typeof answer === 'string'
          ? context.text(answer, status)
          : context.json(answer, status);
      }
      return context.json({
        data: { received: true, duplicate: receipt.duplicate },
      });
    },
  );

  return routes;
}
