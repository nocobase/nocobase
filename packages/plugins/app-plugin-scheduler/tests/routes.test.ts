import {
  authenticationToken,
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
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono, type Context } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import packageMetadata from '../package.json' with { type: 'json' };
import routes from '../server/routes/index.js';
import {
  schedulerAdministrationToken,
  type SchedulerAdministration,
} from '../server/service.js';
import { ScheduleNotFoundError } from '../server/store.js';

const schedule = {
  id: 'schedule-1',
  scope: 'reports',
  jobName: 'nightly',
  backendName: 'memory',
  visibility: 'business',
  title: 'Nightly report',
  cron: '0 0 * * *',
  timezone: 'UTC',
  overlap: 'skip',
  pausable: true,
  manualTrigger: true,
  enabled: true,
  lifecycleState: 'active',
  scheduleStatus: 'active',
  running: false,
  runCount: 1,
  succeededCount: 1,
};

const history = Array.from({ length: 3 }, (_, index) => ({
  id: `occurrence-${index + 1}`,
  scheduleId: 'schedule-1',
  status: 'succeeded',
  triggerType: 'scheduled',
  executionCount: 1,
  scheduledAt: `2026-12-1${8 - index}T00:00:00.000Z`,
  startedAt: `2026-12-1${8 - index}T00:00:01.000Z`,
}));

const WRITES = [
  ['POST', '/scheduler/schedules/schedule-1/enable'],
  ['POST', '/scheduler/schedules/schedule-1/disable'],
  ['POST', '/scheduler/schedules/schedule-1/run'],
  ['POST', '/scheduler/occurrences/occurrence-1/retry'],
  ['PATCH', '/scheduler/config'],
] as const;
const READS = [
  '/scheduler/schedules',
  '/scheduler/schedules/schedule-1',
  '/scheduler/schedules/schedule-1/occurrences',
  '/scheduler/occurrences',
] as const;

function request(method: string, body?: unknown): RequestInit {
  return {
    method,
    ...(body !== undefined
      ? {
          body: JSON.stringify(body),
          headers: { 'content-type': 'application/json' },
        }
      : method === 'PATCH'
        ? {
            body: JSON.stringify({ revision: '1', retentionDays: 30 }),
            headers: { 'content-type': 'application/json' },
          }
        : {}),
  };
}

async function errorOf(response: Response): Promise<Record<string, unknown>> {
  return ((await response.json()) as { error: Record<string, unknown> }).error;
}

async function createRouter(options: {
  authenticated?: boolean;
  /** `true` grants both actions, `false` neither; a list grants those actions. */
  allowed: boolean | readonly ('read' | 'manage')[];
}) {
  const container = new ServiceContainer();
  const granted =
    options.allowed === true
      ? ['read', 'manage']
      : options.allowed === false
        ? []
        : options.allowed;
  const can = vi.fn(
    async (requirement: {
      resource: { type: string; id: string };
      action: string;
    }) =>
      requirement.resource.type === 'resource' &&
      requirement.resource.id === 'scheduler.schedules' &&
      granted.includes(requirement.action as 'read' | 'manage'),
  );
  container.instance(authenticationToken, {
    required: () => async (context: Context, next: () => Promise<void>) => {
      if (options.authenticated === false)
        return context.json({ error: 'Authentication required.' }, 401);
      context.set('auth' as never, { user: { id: 'user-9' } } as never);
      await next();
    },
  } as unknown as Auth);
  container.instance(authorizationToken, {
    middleware: () => async (context: Context, next: () => Promise<void>) => {
      context.set('authz' as never, { can } as never);
      await next();
    },
  } as unknown as Authorization);
  const known = (id: string) => {
    if (id !== schedule.id) throw new ScheduleNotFoundError(id);
  };
  const service = {
    list: vi.fn(async (query: { page: number; pageSize: number }) => ({
      data: query.page === 1 ? [schedule] : [],
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total: 1,
        counts: {
          all: 1,
          business: 1,
          system: 0,
          enabled: 1,
          paused: 0,
          attention: 0,
        },
        canManage: true,
        jobs: { adapter: 'memory' },
      },
    })),
    detail: vi.fn(async (id: string) => {
      known(id);
      return { ...schedule, upcomingRuns: ['2026-12-20T00:00:00.000Z'] };
    }),
    occurrences: vi.fn(
      async (query: {
        scheduleId?: string;
        limit: number;
        after?: { id: string };
      }) => {
        if (query.scheduleId !== undefined) known(query.scheduleId);
        const start = query.after
          ? history.findIndex(({ id }) => id === query.after!.id) + 1
          : 0;
        const data = history.slice(start, start + query.limit);
        const last = data.at(-1);
        return {
          data,
          ...(start + query.limit < history.length && last
            ? { next: { scheduledAt: last.scheduledAt, id: last.id } }
            : {}),
        };
      },
    ),
    setEnabled: vi.fn(async (id: string, enabled: boolean) => {
      known(id);
      return { ...schedule, enabled };
    }),
    run: vi.fn(async (id: string) => {
      known(id);
      return {
        occurrenceId: 'occurrence-9',
        scheduleId: id,
        enqueuedAt: '2026-12-19T00:00:00.000Z',
      };
    }),
    retry: vi.fn(async () => {
      throw new ApiError({
        status: 'ABORTED',
        reason: 'OCCURRENCE_NOT_RETRYABLE',
        domain: 'scheduler',
        message: 'Only a failed or interrupted run can be retried.',
      });
    }),
    updateSettings: vi.fn(async () => ({
      settings: {},
      takesEffect: 'live',
    })),
  };
  container.instance(
    schedulerAdministrationToken,
    service as unknown as SchedulerAdministration,
  );
  const app = {
    appName: 'test',
    publicBasePath: '',
    paths: {} as never,
    config: {
      app: { name: 'test', publicBasePath: '' },
      toApiError: async () => undefined,
    },
    router: new Hono(),
    container,
  } as unknown as AppPluginApplication;
  const router = new Hono();
  for (const route of routes) router.route('/', await route.createRouter(app));
  return { router, can, service };
}

describe('Scheduler routes', () => {
  it('denies anonymous requests through its own authentication middleware', async () => {
    const { router } = await createRouter({
      authenticated: false,
      allowed: true,
    });
    expect((await router.request('/scheduler/schedules')).status).toBe(401);
  });

  it('checks read before looking anything up, and read does not grant manage', async () => {
    const { router, service } = await createRouter({ allowed: ['manage'] });
    for (const path of [...READS, '/scheduler/schedules/missing']) {
      const response = await router.request(path);
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatchObject({
        status: 'PERMISSION_DENIED',
        reason: 'SCHEDULE_ACCESS_REQUIRED',
        domain: 'scheduler',
      });
    }
    expect(service.detail).not.toHaveBeenCalled();
    const reader = await createRouter({ allowed: ['read'] });
    for (const path of READS)
      expect((await reader.router.request(path)).status).toBe(200);
    for (const [method, path] of WRITES) {
      const response = await reader.router.request(path, request(method));
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatchObject({
        reason: 'SCHEDULE_MANAGE_REQUIRED',
      });
    }
    for (const write of Object.values(reader.service).slice(4))
      expect(write).not.toHaveBeenCalled();
  });

  it.each([
    ['enable', true],
    ['disable', false],
  ] as const)(
    'passes the requested state to the scheduler for %s',
    async (action, enabled) => {
      const { router, service } = await createRouter({ allowed: ['manage'] });
      const response = await router.request(
        `/scheduler/schedules/schedule-1/${action}`,
        request('POST'),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ data: { ...schedule, enabled } });
      expect(service.setEnabled).toHaveBeenCalledExactlyOnceWith(
        'schedule-1',
        enabled,
        expect.any(Function),
      );
    },
  );

  it('lets a manager change Schedules, recording who ran one', async () => {
    const { router, service } = await createRouter({ allowed: true });
    const run = await router.request(WRITES[2][1], request('POST'));
    expect(run.status).toBe(200);
    expect(await run.json()).toEqual({
      data: expect.objectContaining({ occurrenceId: 'occurrence-9' }),
    });
    expect(service.run).toHaveBeenCalledWith('schedule-1', 'user-9');
    const retry = await router.request(WRITES[3][1], request('POST'));
    expect(retry.status).toBe(409);
    expect(await errorOf(retry)).toMatchObject({
      reason: 'OCCURRENCE_NOT_RETRYABLE',
    });
    const patch = await router.request(
      '/scheduler/config',
      request('PATCH', { revision: '3', maxOccurrencesPerSchedule: 500 }),
    );
    expect(patch.status).toBe(200);
    expect(service.updateSettings).toHaveBeenCalledWith(
      { revision: '3', maxOccurrencesPerSchedule: 500 },
      'user-9',
    );
  });

  it('refuses config values out of range and fields it does not know', async () => {
    const { router, service } = await createRouter({ allowed: true });
    for (const body of [
      { revision: '1', retentionDays: 0 },
      { revision: '1', maxOccurrencesPerSchedule: 50_001 },
      { revision: '1', autoPrune: false },
      { retentionDays: 30 },
    ]) {
      const response = await router.request(
        '/scheduler/config',
        request('PATCH', body),
      );
      expect(response.status).toBe(400);
    }
    expect(service.updateSettings).not.toHaveBeenCalled();
  });

  it('answers 404 for an id the application does not have', async () => {
    const { router } = await createRouter({ allowed: true });
    for (const [method, path] of [
      ['GET', '/scheduler/schedules/missing'],
      ['GET', '/scheduler/schedules/missing/occurrences'],
      ['POST', '/scheduler/schedules/missing/enable'],
      ['POST', '/scheduler/schedules/missing/disable'],
      ['POST', '/scheduler/schedules/missing/run'],
    ] as const) {
      const response = await router.request(path, { method });
      expect(response.status).toBe(404);
      expect(await errorOf(response)).toMatchObject({
        reason: 'SCHEDULE_NOT_FOUND',
        domain: 'scheduler',
      });
    }
  });

  it('marks every answer, errors included, as not to be cached', async () => {
    const { router } = await createRouter({ allowed: ['read'] });
    for (const [method, path] of [
      ...READS.map((path) => ['GET', path] as const),
      ...WRITES,
    ]) {
      const response = await router.request(path, request(method));
      expect(response.headers.get('cache-control')).toBe('private, no-store');
    }
  });

  it('pages the list by number, capping page and size', async () => {
    const { router, service } = await createRouter({ allowed: true });
    const response = await router.request(
      '/scheduler/schedules?page=2&pageSize=10&visibility=system',
    );
    expect(response.status).toBe(200);
    expect(service.list).toHaveBeenCalledWith(
      { page: 2, pageSize: 10, visibility: 'system' },
      expect.any(Function),
      true,
    );
    for (const query of ['pageSize=101', 'page=1001', 'visibility=internal'])
      expect(
        (await router.request(`/scheduler/schedules?${query}`)).status,
      ).toBe(400);
  });

  it('pages history by an opaque (scheduledAt, id) cursor and validates its filters', async () => {
    const { router, service } = await createRouter({ allowed: true });
    const first = (await (
      await router.request(
        '/scheduler/occurrences?pageSize=2&scheduleId=schedule-1&status=failed&status=interrupted&triggerType=manual&from=2026-12-01T00:00:00.000Z&to=2026-12-31T00:00:00Z',
      )
    ).json()) as { data: { id: string }[]; meta: { nextPageToken?: string } };
    expect(first.data.map(({ id }) => id)).toEqual([
      'occurrence-1',
      'occurrence-2',
    ]);
    expect(service.occurrences).toHaveBeenLastCalledWith(
      {
        scheduleId: 'schedule-1',
        statuses: ['failed', 'interrupted'],
        triggerType: 'manual',
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-31T00:00:00.000Z'),
        limit: 2,
      },
      expect.any(Function),
    );
    const second = (await (
      await router.request(
        `/scheduler/schedules/schedule-1/occurrences?pageSize=2&pageToken=${first.meta.nextPageToken}`,
      )
    ).json()) as { data: { id: string }[]; meta: { nextPageToken?: string } };
    expect(service.occurrences).toHaveBeenLastCalledWith(
      expect.objectContaining({
        scheduleId: 'schedule-1',
        after: { scheduledAt: '2026-12-17T00:00:00.000Z', id: 'occurrence-2' },
      }),
    );
    expect(second.data.map(({ id }) => id)).toEqual(['occurrence-3']);
    expect(second.meta).toEqual({});
    for (const query of [
      'pageToken=forged',
      'status=done',
      'from=yesterday',
      'from=2026-12-02T00:00:00Z&to=2026-12-01T00:00:00Z',
    ]) {
      const response = await router.request(`/scheduler/occurrences?${query}`);
      expect(response.status).toBe(400);
    }
  });
});

describe('Scheduler API document', () => {
  it('declares nine routes, each ejectable, with a unique operation', async () => {
    const { router } = await createRouter({ allowed: true });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'test', version: '0.0.0' },
    });
    const operations = Object.entries(document.paths ?? {}).flatMap(
      ([path, item]) =>
        Object.entries(item ?? {}).map(
          ([method, operation]) =>
            `${method.toUpperCase()} ${path} ${(operation as { operationId?: string }).operationId}`,
        ),
    );
    expect(operations.sort()).toEqual(
      [
        'GET /api/scheduler/occurrences schedulerListAllOccurrences',
        'GET /api/scheduler/schedules schedulerListSchedules',
        'GET /api/scheduler/schedules/{scheduleId} schedulerGetSchedule',
        'GET /api/scheduler/schedules/{scheduleId}/occurrences schedulerListOccurrences',
        'PATCH /api/scheduler/config schedulerUpdateConfig',
        'POST /api/scheduler/occurrences/{occurrenceId}/retry schedulerRetryOccurrence',
        'POST /api/scheduler/schedules/{scheduleId}/disable schedulerDisableSchedule',
        'POST /api/scheduler/schedules/{scheduleId}/enable schedulerEnableSchedule',
        'POST /api/scheduler/schedules/{scheduleId}/run schedulerRunSchedule',
      ].sort(),
    );
    expect(
      Object.keys(packageMetadata.nocobase.ejectable.server).sort(),
    ).toEqual(operations.map((operation) => operation.split(' ')[2]).sort());
    expect(document.components?.schemas).toHaveProperty('SchedulerSchedule');
  });

  it('declares an audit target on every write', async () => {
    const { router } = await createRouter({ allowed: true });
    const declared = new Map<string, unknown>();
    const symbolOf = (handler: object, name: string) =>
      Object.getOwnPropertySymbols(handler).find(
        (candidate) => candidate.description === name,
      );
    for (const route of router.routes) {
      // A sub-router with its own error handler wraps each handler it mounts.
      let handler = route.handler as unknown as Record<
        string | symbol,
        unknown
      >;
      while (handler.__COMPOSED_HANDLER)
        handler = handler.__COMPOSED_HANDLER as typeof handler;
      const symbol = symbolOf(handler, 'describeAudit');
      if (!symbol) continue;
      const resolve = handler[symbol] as (context: unknown) => {
        resource: string;
        operationName: { key: string };
        target: (context: unknown) => unknown;
      };
      const context = {
        req: { param: (name: string) => `${name}-value` },
      };
      const declaration = resolve(context);
      declared.set(`${route.method} ${route.path}`, {
        resource: declaration.resource,
        operation: declaration.operationName.key,
        target: declaration.target(context),
      });
    }
    expect(Object.fromEntries(declared)).toEqual({
      'POST /scheduler/schedules/:scheduleId/enable': {
        resource: 'scheduleDefinitions',
        operation: 'audit.operations.enableSchedule',
        target: { collection: 'scheduleDefinitions', key: 'scheduleId-value' },
      },
      'POST /scheduler/schedules/:scheduleId/disable': {
        resource: 'scheduleDefinitions',
        operation: 'audit.operations.disableSchedule',
        target: { collection: 'scheduleDefinitions', key: 'scheduleId-value' },
      },
      'POST /scheduler/schedules/:scheduleId/run': {
        resource: 'scheduleDefinitions',
        operation: 'audit.operations.runSchedule',
        target: { collection: 'scheduleDefinitions', key: 'scheduleId-value' },
      },
      'POST /scheduler/occurrences/:occurrenceId/retry': {
        resource: 'scheduleOccurrences',
        operation: 'audit.operations.retryOccurrence',
        target: {
          collection: 'scheduleOccurrences',
          key: 'occurrenceId-value',
        },
      },
      'PATCH /scheduler/config': {
        resource: 'scheduler',
        operation: 'audit.operations.updateConfig',
        target: { collection: 'configEntries', key: 'scheduler' },
      },
    });
  });
});
