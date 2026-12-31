import { createTestNotificationRuntime } from '@nocobase/notification/testing';
import { notificationServiceToken } from '@nocobase/notification';
import {
  authenticationToken,
  userAdministrationServiceToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { I18nRuntime } from '@nocobase/i18n';
import { createI18nMiddleware } from '@nocobase/i18n/server';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import serverLocales from '../server/locales/index.js';
import { withRecipientNames } from '../server/recipient-names.js';
import routes from '../server/routes/index.js';
import {
  notificationRuntimeToken,
  type NotificationRuntime,
} from '../server/runtime.js';
import {
  NOTIFICATION_NAMESPACE,
  type NotificationConfigInput,
} from '@nocobase/notification';
import { NotificationTransportUnavailableError } from '@nocobase/notification';
const apiRoutes = {
  async createRouter(
    app: Parameters<(typeof routes)[number]['createRouter']>[0],
  ) {
    const router = new Hono();
    for (const route of routes)
      router.route('/', await route.createRouter(app));
    return router;
  },
};

describe('@nocobase/app-plugin-notification routes', () => {
  it.each([
    ['kinds/logs', 'templates/logs'],
    ['logs/kinds', 'dispatches/kinds'],
  ])('preserves ids in %s successor links', async (path, next) => {
    const { router } = await createRouter();
    const response = await router.request('/notifications/' + path);
    expect(response.headers.get('Link')).toContain(
      '/notifications/' + next + '>',
    );
  });
  it('keeps logs on the notification settings read action', async () => {
    const { router, require } = await createRouter();

    const response = await router.request('/notifications/logs');

    expect(response.status).toBe(200);
    expect(response.headers.get('Deprecation')).toBe('true');
    expect(response.headers.get('Link')).toBe(
      '</notifications/dispatches>; rel="successor-version"',
    );
    expect(require).toHaveBeenCalledWith({
      resource: { type: 'resource', id: 'notification' },
      action: 'read',
    });
  });

  it.each([
    ['GET', '/notifications/logs', 'read'],
    ['GET', '/notifications/channels', 'read'],
    ['GET', '/notifications/kinds', 'read'],
    ['GET', '/notifications/deliveries', 'read'],
    ['POST', '/notifications/channels/inbox/test', 'manage'],
    ['POST', '/notifications/deliveries/delivery-1/retry', 'manage'],
  ])('refuses %s %s without the %s action', async (method, path, action) => {
    const { router, require } = await createRouter({ allowed: false });

    const response = await router.request(path, {
      method,
      ...(method === 'POST'
        ? {
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ reason: 'Fixed', locale: 'en-US' }),
          }
        : {}),
    });

    expect(response.status).toBe(403);
    expect(require).toHaveBeenCalledWith({
      resource: { type: 'resource', id: 'notification' },
      action,
    });
  });

  it('serves preferences to any signed-in user without a permission check', async () => {
    const { router, require, preferencesFor } = await createRouter({
      allowed: false,
    });

    const response = await router.request('/notifications/preferences');

    expect(response.status).toBe(200);
    expect(preferencesFor).toHaveBeenCalledWith('user-1');
    expect(require).not.toHaveBeenCalled();
  });

  it('requires authentication for logs', async () => {
    const { router, require } = await createRouter({ authenticated: false });
    expect((await router.request('/notifications/logs')).status).toBe(401);
    expect((await router.request('/notifications/preferences')).status).toBe(
      401,
    );
    expect(require).not.toHaveBeenCalled();
  });

  it.each([
    ['GET', '/notifications/testTargets'],
    ['POST', '/notifications/testSends'],
    ['GET', '/notifications/testSends/previous-test'],
  ])('does not expose the removed %s %s endpoint', async (method, path) => {
    const { router, require } = await createRouter();
    const response = await router.request(path, {
      method,
      headers: { 'x-nocobase-notification-test': '1' },
    });
    expect(response.status).toBe(404);
    expect(require).not.toHaveBeenCalled();
  });
});

describe('sensitive routes', () => {
  const post = (router: Hono, path: string, body: unknown = {}) =>
    router.request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('limits test sends per user and answers 429 with Retry-After', async () => {
    const testChannel = vi.fn(async () => ({
      notificationId: 'n-1',
      status: 'completed',
    }));
    const options: { rateLimits: NotificationConfigInput['rateLimits'] } = {
      rateLimits: { channelTest: { max: 2, windowMs: 60_000 } },
    };
    const { router } = await createRouter({
      get rateLimits() {
        return options.rateLimits;
      },
      runtime: { testChannel } as never,
    });

    for (let index = 0; index < 2; index += 1)
      expect(
        (await post(router, '/notifications/channels/inbox/test')).status,
      ).toBe(200);
    const limited = await post(router, '/notifications/channels/inbox/test');

    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    await expect(limited.json()).resolves.toMatchObject({
      error: { status: 'RESOURCE_EXHAUSTED', reason: 'RATE_LIMITED' },
    });
    expect(testChannel).toHaveBeenCalledTimes(2);

    // A saved limit applies to the next request, without a restart; the refused request counted too.
    options.rateLimits = { channelTest: { max: 4, windowMs: 60_000 } };
    expect(
      (await post(router, '/notifications/channels/inbox/test')).status,
    ).toBe(200);
    expect(
      (await post(router, '/notifications/channels/inbox/test')).status,
    ).toBe(429);
  });

  it('refuses a delivery page token on a day that does not exist before reading the log', async () => {
    const listDeliveryLog = vi.fn(async () => []);
    const { router } = await createRouter({
      runtime: {
        logs: {
          listDeliveryLog,
          countDeliveryStatuses: vi.fn(async () => ({})),
        },
      } as never,
    });
    const token = Buffer.from(
      JSON.stringify({ createdAt: '2026-02-30T00:00:00Z', id: 'd-1' }),
    ).toString('base64url');

    const response = await router.request(
      `/notifications/deliveries?pageToken=${token}`,
    );

    expect(response.status).toBe(400);
    expect(listDeliveryLog).not.toHaveBeenCalled();
  });

  it('answers 400 when the channel to test cannot start', async () => {
    const { router } = await createRouter({
      runtime: {
        testChannel: vi.fn(async () => {
          throw new NotificationTransportUnavailableError('SMTP host missing');
        }),
      } as never,
    });

    const response = await post(router, '/notifications/channels/inbox/test');

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { reason: 'NOTIFICATION_TRANSPORT_UNAVAILABLE' },
    });
  });

  it('answers 409 when the channel of the delivery cannot start, and records who retried', async () => {
    const retryDelivery = vi.fn(async () => {
      throw new NotificationTransportUnavailableError('Channel is disabled');
    });
    const { router } = await createRouter({
      runtime: {
        retryDelivery,
        logs: {
          getDelivery: vi.fn(async () => ({ delivery: { id: 'delivery-1' } })),
        },
      } as never,
    });

    const response = await post(
      router,
      '/notifications/deliveries/delivery-1/retry',
      { reason: 'SMTP fixed' },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { reason: 'NOTIFICATION_TRANSPORT_UNAVAILABLE' },
    });
    expect(retryDelivery).toHaveBeenCalledWith({
      deliveryId: 'delivery-1',
      reason: 'SMTP fixed',
      requestedBy: 'user-1',
    });
  });
});

describe('failure guidance', () => {
  const text = (key: string, defaultValue: string) => ({
    ns: NOTIFICATION_NAMESPACE,
    key,
    defaultValue,
  });
  const error = {
    code: 'E_SIGNATURE',
    category: 'provider' as const,
    message: 'token=secret-token refused',
  };
  const entry = (lastError: object, providerType = 'custom') => ({
    delivery: { id: 'd-1', status: 'failed', providerType, lastError },
    sourceType: 'application',
  });
  const describeError = vi.fn(
    (_type: string, { code }: { readonly code?: string }) =>
      code === 'E_SIGNATURE'
        ? {
            summary: text('errors.logNotFound', 'English summary'),
            action: 'Correct the signature.',
            link: { text: 'Channels', path: '/settings/notifications' },
          }
        : code === 'E_EXTERNAL'
          ? {
              summary: 'Elsewhere',
              link: { text: 'Away', path: 'https://evil.test/' },
            }
          : undefined,
  );

  it('explains the errors of the list, the attempts and a test in the request language, from the code and category alone', async () => {
    describeError.mockClear();
    const { router } = await createRouter({
      runtime: {
        describeError,
        testChannel: vi.fn(async () => ({
          notificationId: 'n-1',
          status: 'partial',
          deliveries: [
            { id: 'd-0', status: 'accepted', provider: { type: 'custom' } },
            {
              id: 'd-1',
              status: 'failed',
              provider: { type: 'custom' },
              error,
            },
          ],
        })),
        logs: {
          listDeliveryLog: vi.fn(async () => [entry(error)]),
          countDeliveryStatuses: vi.fn(async () => ({})),
          getDelivery: vi.fn(async () => ({
            ...entry(error),
            attempts: [{ id: 'a-1', providerType: 'custom', error }],
            retryAudits: [],
          })),
        },
      } as never,
    });
    const described = {
      code: 'E_SIGNATURE',
      category: 'provider',
      message: 'Provider unavailable',
      summary: '未找到通知日志。',
      action: 'Correct the signature.',
      link: { text: 'Channels', path: '/settings/notifications' },
    };
    const init = { headers: { 'accept-language': 'zh-CN' } };
    const list = await router.request('/notifications/deliveries', init);
    const detail = await router.request('/notifications/deliveries/d-1', init);
    const tested = await router.request('/notifications/channels/custom/test', {
      ...init,
      method: 'POST',
    });

    const bodies = [
      await list.json(),
      await detail.json(),
      await tested.json(),
    ];
    expect(bodies[0].data[0].delivery.lastError).toEqual(described);
    expect(bodies[1].data.delivery.lastError).toEqual(described);
    expect(bodies[1].data.attempts[0].error).toEqual(described);
    // The failure of any recipient decides what a test shows.
    expect(bodies[2].data).toEqual({
      notificationId: 'n-1',
      status: 'partial',
      delivery: { id: 'd-1', status: 'failed', lastError: described },
    });
    expect(JSON.stringify(bodies)).not.toContain('secret-token');
    for (const [, input] of describeError.mock.calls)
      expect(input).toEqual({ code: 'E_SIGNATURE', category: 'provider' });
  });

  it('leaves an error its channel type does not explain as it is, and links no other site', async () => {
    describeError.mockClear();
    const timeout = {
      code: 'PROVIDER_TIMEOUT',
      category: 'timeout',
      message: 'x',
    };
    const { router } = await createRouter({
      runtime: {
        describeError,
        logs: {
          listDeliveryLog: vi.fn(async () => [
            entry({ code: 'E_OTHER', category: 'provider', message: 'x' }),
            entry(timeout),
            entry({ code: 'E_EXTERNAL', message: 'x' }),
          ]),
          countDeliveryStatuses: vi.fn(async () => ({})),
        },
      } as never,
    });
    const { data } = await (
      await router.request('/notifications/deliveries')
    ).json();
    expect(
      data.map((item: { delivery: { lastError: object } }) =>
        Object.keys(item.delivery.lastError).sort(),
      ),
    ).toEqual([
      ['category', 'code', 'message'],
      ['category', 'code', 'message'],
      ['code', 'message', 'summary'],
    ]);
    // The service's own codes are not the channel type's to explain.
    expect(describeError.mock.calls.map(([, input]) => input.code)).toEqual([
      'E_OTHER',
      'E_EXTERNAL',
    ]);
  });
});

describe('API document', () => {
  it('declares every route with a unique operation', async () => {
    const { contribution } = await createRouter();

    expect(findUndeclaredApiRoutes(contribution)).toEqual([]);
    const document = await generateApiDocument(contribution, {
      info: { title: 'test', version: '0.0.0' },
    });
    const operations = Object.entries(document.paths ?? {}).flatMap(
      ([path, item]) =>
        Object.entries(item ?? {}).map(([method, operation]) => [
          `${method.toUpperCase()} ${path}`,
          (operation as { operationId?: string }).operationId,
          (operation as { tags?: string[] }).tags,
        ]),
    );
    const tags = ['Notification'];
    expect(document.paths?.['/api/notifications/kinds']?.get?.deprecated).toBe(
      true,
    );
    expect(document.paths?.['/api/notifications/logs']?.get?.deprecated).toBe(
      true,
    );
    expect(operations).toEqual([
      ['GET /api/notifications/templates', 'notificationsListTemplates', tags],
      [
        'GET /api/notifications/templates/{templateId}',
        'notificationsGetTemplate',
        tags,
      ],
      [
        'DELETE /api/notifications/templates/{templateId}',
        'notificationsResetTemplate',
        tags,
      ],
      [
        'PUT /api/notifications/templates/{templateId}',
        'notificationsUpdateTemplate',
        tags,
      ],
      [
        'POST /api/notifications/templates/{templateId}/preview',
        'notificationsPreviewTemplate',
        tags,
      ],
      [
        'GET /api/notifications/dispatches/{dispatchId}',
        'notificationsGetDispatch',
        tags,
      ],
      [
        'GET /api/notifications/dispatches',
        'notificationsListDispatches',
        tags,
      ],
      ['GET /api/notifications/logs', 'notificationsListLogs', tags],
      ['GET /api/notifications/logs/{logId}', 'notificationsGetLog', tags],
      ['GET /api/notifications/channels', 'notificationsListChannels', tags],
      ['POST /api/notifications/channels', 'notificationsCreateChannel', tags],
      [
        'POST /api/notifications/channels/{name}/test',
        'notificationsTestChannel',
        tags,
      ],
      [
        'PATCH /api/notifications/channels/{name}',
        'notificationsUpdateChannel',
        tags,
      ],
      [
        'DELETE /api/notifications/channels/{name}',
        'notificationsDeleteChannel',
        tags,
      ],
      [
        'GET /api/notifications/runtimeSettings',
        'notificationsGetRuntimeSettings',
        tags,
      ],
      [
        'PATCH /api/notifications/runtimeSettings',
        'notificationsUpdateRuntimeSettings',
        tags,
      ],
      ['GET /api/notifications/kinds', 'notificationsListKinds', tags],
      ['GET /api/notifications/kinds/{kindId}', 'notificationsGetKind', tags],
      [
        'PUT /api/notifications/kinds/{kindId}/template',
        'notificationsUpdateKindTemplate',
        tags,
      ],
      [
        'POST /api/notifications/kinds/{kindId}/preview',
        'notificationsPreviewKind',
        tags,
      ],
      [
        'GET /api/notifications/deliveries',
        'notificationsListDeliveries',
        tags,
      ],
      [
        'GET /api/notifications/deliveries/{deliveryId}',
        'notificationsGetDelivery',
        tags,
      ],
      [
        'POST /api/notifications/deliveries/{deliveryId}/retry',
        'notificationsRetryDelivery',
        tags,
      ],
      [
        'GET /api/notifications/preferences',
        'notificationsGetPreferences',
        tags,
      ],
      [
        'PUT /api/notifications/preferences',
        'notificationsUpdatePreferences',
        tags,
      ],
    ]);
    expect(document.components?.schemas).toHaveProperty(
      'NotificationLogDetails',
    );
  });
});

interface RouterOptions {
  readonly allowed?: boolean;
  readonly authenticated?: boolean;
  readonly rateLimits?: NotificationConfigInput['rateLimits'];
  readonly runtime?: Partial<NotificationRuntime>;
}

async function createRouter(options: RouterOptions = {}): Promise<{
  readonly router: Hono;
  /** The plugin's own router, as the application mounts it under `/api`. */
  readonly contribution: Hono;
  readonly require: ReturnType<typeof vi.fn>;
  readonly preferencesFor: ReturnType<typeof vi.fn>;
}> {
  const container = new ServiceContainer();
  container.instance(notificationServiceToken, createTestNotificationRuntime());
  const require = vi.fn(async () => {
    if (options.allowed === false)
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'AUTHORIZATION_DENIED',
        domain: 'authorization',
        message: 'Permission denied.',
      });
  });
  const preferencesFor = vi.fn(async () => ({ channelTypes: [], kinds: [] }));
  container.instance(authenticationToken, {
    required: () => async (context, next) => {
      if (options.authenticated === false) {
        return context.json(
          { code: 'UNAUTHORIZED', message: 'Authentication required' },
          401,
        );
      }
      context.set('auth', { user: { id: 'user-1' }, session: {} });
      await next();
    },
  } as unknown as Auth);
  container.instance(authorizationToken, {
    middleware: () => async (context, next) => {
      context.set('authz', { require });
      await next();
    },
  } as unknown as Authorization);
  container.instance(notificationRuntimeToken, {
    logs: { get: vi.fn(), listDetails: vi.fn(async () => []) },
    preferencesFor,
    ...options.runtime,
  } as unknown as NotificationRuntime);

  const contribution = await apiRoutes.createRouter({
    appName: 'test',
    publicBasePath: '',
    config: {
      get: () => ({
        channels: {},
        ...(options.rateLimits ? { rateLimits: options.rateLimits } : {}),
      }),
    },
    paths: {} as never,
    router: new Hono(),
    container,
  } as unknown as AppPluginApplication);
  const runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
  });
  runtime.registerNamespace(NOTIFICATION_NAMESPACE, serverLocales);
  await runtime.init();
  const router = new Hono();
  router.use('*', createI18nMiddleware(runtime));
  router.route('/', contribution);
  return {
    router,
    contribution,
    require,
    preferencesFor,
  };
}

describe('delivery log recipients', () => {
  const entry = (channelType: string, recipientKey: string) => ({
    delivery: { channelType, recipientKey } as never,
    sourceType: 'application',
  });

  it('names the users in-app deliveries go to with one lookup, and leaves other recipients alone', async () => {
    const container = new ServiceContainer();
    const list = vi.fn(async () => ({
      items: [{ id: 'u1', name: 'Alice', email: 'alice@example.com' }],
      total: 1,
      page: 1,
      pageSize: 2,
    }));
    container.instance(userAdministrationServiceToken, { list } as never);
    const named = await withRecipientNames(container, [
      entry('in-app', 'u1'),
      entry('in-app', 'u1'),
      entry('email', 'u1'),
      entry('in-app', 'gone'),
    ]);
    expect(named.map((item) => item.recipientName)).toEqual([
      'Alice',
      'Alice',
      undefined,
      undefined,
    ]);
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith({
      userIds: ['u1', 'gone'],
      kind: 'all',
      pageSize: 2,
    });
    // An account with neither a name nor a username shows its email masked.
    const unnamed = new ServiceContainer();
    unnamed.instance(userAdministrationServiceToken, {
      list: vi.fn(async () => ({
        items: [{ id: 'u2', name: '', email: 'carol@example.com' }],
        total: 1,
        page: 1,
        pageSize: 1,
      })),
    } as never);
    expect(
      (await withRecipientNames(unnamed, [entry('in-app', 'u2')]))[0]
        ?.recipientName,
    ).toBe('ca***@example.com');
    // Without the user directory the log keeps the user ids.
    expect(
      await withRecipientNames(new ServiceContainer(), [entry('in-app', 'u1')]),
    ).toEqual([entry('in-app', 'u1')]);
  });
});
