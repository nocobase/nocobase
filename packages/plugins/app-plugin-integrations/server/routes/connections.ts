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

import { CONNECTIONS_DOMAIN, CONNECTIONS_SETTINGS } from '../constants.js';
import { isConnectionsError } from '../errors.js';
import type {
  ConnectionRunRecord,
  DefaultConnectionsService,
} from '../services/connections.js';
import type {
  ConnectionPlatformRegistry,
  ConnectionRecord,
} from '../tokens.js';
import {
  ConnectionParams,
  ConnectionPlatformSchema,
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
} from './schemas.js';

export interface ConnectionsRoutesOptions {
  /** The session check: `Auth.required()`. */
  readonly authenticate: MiddlewareHandler;
  /** The authorization middleware, which sets `authz` on the context. */
  readonly authorization: MiddlewareHandler;
  readonly service: DefaultConnectionsService;
  readonly platforms: ConnectionPlatformRegistry;
  /** The application's public base path, such as `/main`, for the webhook address a platform is given. */
  readonly publicBasePath: () => string;
}

const tags = ['Connections'];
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
    domain: CONNECTIONS_DOMAIN,
    message: error.message,
    ...(error.details ? { metadata: error.details } : {}),
  };
  switch (error.code) {
    case 'CONNECTION_NOT_FOUND':
    case 'WEBHOOK_NOT_SUPPORTED':
      return new ApiError({ status: 'NOT_FOUND', ...base });
    case 'CONNECTION_ALREADY_EXISTS':
      return new ApiError({ status: 'ALREADY_EXISTS', ...base });
    case 'UNKNOWN_PLATFORM':
    case 'INVALID_SETTINGS':
    case 'UNKNOWN_SECRET_FIELD':
    case 'UNKNOWN_CAPABILITY':
      return new ApiError({ status: 'INVALID_ARGUMENT', ...base });
    case 'SECRETS_NOT_CONFIGURED':
    case 'SECRET_UNAVAILABLE':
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
 * The settings API over connections, behind the `connections` settings item (`read` to see, `manage` to change and
 * test), and the public webhook each platform verifies on its own.
 */
export function createConnectionsRoutes(
  options: ConnectionsRoutesOptions,
): Hono<AuthorizationEnv> {
  const { authenticate, authorization, service, platforms, publicBasePath } =
    options;
  const routes = new Hono<AuthorizationEnv>();

  const gate = (action: 'read' | 'manage') =>
    createMiddleware<AuthorizationEnv>(async (context, next) => {
      await context.get('authz').require({
        resource: { type: 'settings', id: CONNECTIONS_SETTINGS },
        action,
      });
      await next();
    });
  const read = [authenticate, authorization, gate('read')] as const;
  const manage = [authenticate, authorization, gate('manage')] as const;

  const view = async (record: ConnectionRecord): Promise<ConnectionView> => ({
    id: record.id,
    platform: record.platform,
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
    platformRegistered: Boolean(platforms.get(record.platform)),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });

  const found = async (connectionId: string): Promise<ConnectionRecord> => {
    const record = await service.get(connectionId);
    if (!record)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'CONNECTION_NOT_FOUND',
        domain: CONNECTIONS_DOMAIN,
        message: `Connection ${connectionId} was not found.`,
      });
    return record;
  };

  routes.get(
    '/connections',
    ...read,
    describeRoute({
      tags,
      summary: 'List connections',
      operationId: 'connectionsListConnections',
      description: 'Requires the `connections` settings item `read`.',
      responses: {
        '200': listResponse(ConnectionSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListConnectionsQuery),
    async (context) => {
      const { platform } = context.req.valid('query');
      const records = await service.list(platform);
      const data = await Promise.all(records.map(view));
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.get(
    '/connections/platforms',
    ...read,
    describeRoute({
      tags,
      summary: 'List connection platforms',
      operationId: 'connectionsListPlatforms',
      description:
        'The platforms registered in this application. Requires the `connections` settings item `read`.',
      responses: {
        '200': listResponse(ConnectionPlatformSchema),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = platforms.list().map((platform) => ({
        id: platform.id,
        secretFields: [...platform.secretFields],
        capabilities: (platform.capabilities ?? []).map((capability) => ({
          id: capability.id,
          default: capability.default !== false,
        })),
        webhook: Boolean(platform.webhook),
        longLived: platform.start !== undefined,
      }));
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.post(
    '/connections',
    ...manage,
    describeRoute({
      tags,
      summary: 'Create a connection',
      operationId: 'connectionsCreateConnection',
      description:
        'Validates the settings with the platform and seals the secrets. Requires the `connections` settings item `manage`.',
      responses: {
        '201': dataResponse(ConnectionSchema),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'An unknown platform, settings the platform refuses, an unknown secret field, or no secret keys configured.',
        ),
        '409': apiErrorResponse(409),
      },
    }),
    apiValidator('json', CreateConnectionInput),
    async (context) => {
      const input = context.req.valid('json');
      const record = await mapped(() => service.create(input));
      return context.json({ data: await view(record) }, 201);
    },
  );

  routes.get(
    '/connections/:connectionId',
    ...read,
    describeRoute({
      tags,
      summary: 'Get a connection',
      operationId: 'connectionsGetConnection',
      description: 'Requires the `connections` settings item `read`.',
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
    '/connections/:connectionId',
    ...manage,
    describeRoute({
      tags,
      summary: 'Update a connection',
      operationId: 'connectionsUpdateConnection',
      description:
        'Changes what is given; a secret field left out keeps its value. Requires the `connections` settings item `manage`.',
      responses: {
        '200': dataResponse(ConnectionSchema),
        ...apiErrorResponses,
        '400': apiErrorResponse(
          400,
          'Settings the platform refuses, an unknown secret field, or secrets that cannot be sealed or opened.',
        ),
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    apiValidator('json', UpdateConnectionInput),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      const input = context.req.valid('json');
      const record = await mapped(() => service.update(connectionId, input));
      return context.json({ data: await view(record) });
    },
  );

  routes.delete(
    '/connections/:connectionId',
    ...manage,
    describeRoute({
      tags,
      summary: 'Delete a connection',
      operationId: 'connectionsDeleteConnection',
      description:
        'Removes the connection with its runs and inbox. Requires the `connections` settings item `manage`.',
      responses: {
        '204': emptyResponse(),
        ...apiErrorResponses,
        '404': apiErrorResponse(404),
      },
    }),
    apiValidator('param', ConnectionParams),
    async (context) => {
      const { connectionId } = context.req.valid('param');
      await found(connectionId);
      await service.remove(connectionId);
      return context.body(null, 204);
    },
  );

  routes.post(
    '/connections/:connectionId/test',
    ...manage,
    describeRoute({
      tags,
      summary: 'Test a connection',
      operationId: 'connectionsTestConnection',
      description:
        'Checks the credentials with the platform, records the test as a run and keeps the identity it found. A failed test is answered 200 with state `failed`. Requires the `connections` settings item `manage`.',
      responses: {
        '200': dataResponse(ConnectionRunOutcomeSchema),
        ...apiErrorResponses,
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
    '/connections/:connectionId/runs',
    ...read,
    describeRoute({
      tags,
      summary: 'List the runs of a connection',
      operationId: 'connectionsListRuns',
      description:
        'A page of runs, the most recent first, tests left out: the connection itself says how its last test went. Requires the `connections` settings item `read`.',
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
    '/connections/:connectionId/webhook',
    ...read,
    describeRoute({
      tags,
      summary: 'Read the webhook of a connection',
      operationId: 'connectionsReadWebhook',
      description:
        'The address to give the platform, when the inbox last received for this connection, and how many events wait or failed. Requires the `connections` settings item `read`.',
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
          supported: Boolean(platforms.get(record.platform)?.webhook),
          path: `${publicBasePath()}/api/connections/${encodeURIComponent(connectionId)}/webhook`,
          lastReceivedAt: iso(inbox.lastReceivedAt),
          pending: inbox.pending,
          failed: inbox.failed,
          lastError: inbox.lastError,
        },
      });
    },
  );

  // Public: the platform's own verification (signature, timestamp or one-time state) is the boundary.
  routes.post(
    '/connections/:connectionId/webhook',
    describeRoute({
      tags,
      summary: 'Receive a webhook for a connection',
      operationId: 'connectionsReceiveWebhook',
      description:
        'Reached without a credential: the platform verifies the request, then it is stored and answered at once and handled later from the inbox. A redelivered event is stored once. A platform may answer with its own body, such as a URL verification challenge.',
      security: [],
      responses: {
        '200': dataResponse(WebhookReceiptSchema),
        '401': apiErrorResponse(401, 'The platform refused the request.'),
        '404': apiErrorResponse(
          404,
          'No enabled connection, or its platform takes no webhooks.',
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
          domain: CONNECTIONS_DOMAIN,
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
