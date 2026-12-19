import { afterEach, expect, it, vi } from 'vitest';
import { AppConfig } from '@nocobase/app-server/config';
import type { AppWebSocketEvents, AppWebSocket } from '@nocobase/app-websocket';
import type { Logger } from '@nocobase/logging';
import { AppRuntimeRegistry } from '../dist/app-registry.js';
import { deploymentSignal } from '../dist/deployment-control.js';
import { activateForRequest } from '../dist/on-demand.js';
import {
  rotationLimit,
  sampleRotationPressure,
} from '../dist/management/index.js';
import type { IncomingMessage } from 'node:http';

const registries: AppRuntimeRegistry[] = [];
afterEach(async () => {
  await Promise.all(
    registries.splice(0).map((registry) => registry.destroyAll()),
  );
  vi.useRealTimers();
});
const MiB = 1024 ** 2;
/** Moves the clock past capacity admission's recent-use protection, leaving timers real. */
function laterThanRecentUse() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + 61_000);
}
function registry(
  options: ConstructorParameters<typeof AppRuntimeRegistry>[0] = {},
) {
  const instance = new AppRuntimeRegistry({
    startEvictionLoop: false,
    sampleMemory: () => ({
      heapUsed: 100 * MiB,
      heapLimit: 1280 * MiB,
      rss: 200 * MiB,
      available: 8192 * MiB,
    }),
    resolveFactory: () => () => ({
      fetch: () => new Response('ok'),
      config: new AppConfig(),
    }),
    ...options,
  });
  registries.push(instance);
  return instance;
}

it('keeps sockets alive across three idle and dormancy cycles, counts only opens, and preserves callbacks', async () => {
  vi.useFakeTimers();
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const hibernate = vi.fn();
  const host = registry({
    idleTtlMs: 100,
    dormancy: { hibernate, materialize: async () => {} },
    resolveFactory: () => () => ({
      fetch: () => new Response('ok'),
      config: new AppConfig(),
      websocket: () => ({ onOpen, onClose }),
    }),
  });
  await host.create('a', { resourcePolicy: { dormantAfterMs: 1000 } });
  const handle = await host.ensureActiveHandle('a');
  const events = (await handle.acceptWebSocket!(
    new Request('http://localhost/a/ws'),
  )) as AppWebSocketEvents;
  expect(host.requireSnapshot('a').activeConnections).toBe(0);
  const socket = { close: vi.fn() } as unknown as AppWebSocket;
  await events.onOpen!({ type: 'open' }, socket);
  for (let i = 0; i < 3; i++) {
    await vi.advanceTimersByTimeAsync(1001);
    await host.sweep();
    expect(host.requireSnapshot('a').activeConnections).toBe(1);
    expect(host.getMetrics().activations).toBe(1);
  }
  const close = {
    type: 'close',
    code: 1000,
    reason: '',
    wasClean: true,
  } as const;
  await events.onClose!(close, socket);
  await events.onClose!(close, socket);
  expect(host.requireSnapshot('a').activeConnections).toBe(0);
  expect(onOpen).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledTimes(2);
  await host.sweep();
  expect(host.isActive('a')).toBe(true);
  await vi.advanceTimersByTimeAsync(101);
  await host.sweep();
  expect(host.isActive('a')).toBe(false);
  expect(hibernate).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(900);
  await host.sweep();
  expect(hibernate).toHaveBeenCalledOnce();
});

it('counts a safe dormancy stop once even before the idle stop deadline', async () => {
  vi.useFakeTimers();
  const hibernate = vi.fn();
  const host = registry({
    idleTtlMs: 10_000,
    dormancy: { hibernate, materialize: async () => {} },
  });
  await host.create('a', { resourcePolicy: { dormantAfterMs: 1000 } });
  await vi.advanceTimersByTimeAsync(1001);
  expect(await host.hibernateIdle()).toEqual(['a']);
  expect(host.isActive('a')).toBe(false);
  expect(host.getMetrics()).toMatchObject({
    evictions: 1,
    idleEvictions: 1,
    dormancies: 1,
  });
  expect(await host.hibernateIdle()).toEqual([]);
  expect(hibernate).toHaveBeenCalledOnce();
});

it('reserves starting Apps atomically, releases failed starts and evicts the effective LRU', async () => {
  let release!: () => void;
  const started = new Promise<void>((resolve) => {
    release = resolve;
  });
  const factoryEntered = Promise.withResolvers<void>();
  const host = registry({
    maxActiveApps: 1,
    resolveFactory: (definition) => async () => {
      if (definition.id === 'slow') {
        factoryEntered.resolve();
        await started;
      }
      if (definition.id === 'broken') throw new Error('broken');
      return { fetch: () => new Response('ok'), config: new AppConfig() };
    },
  });
  await host.register('slow');
  const slow = host.ensureActive('slow');
  await factoryEntered.promise;
  expect(host.startCapacity()).toMatchObject({
    canStart: false,
    reason: 'maxActiveApps',
  });
  const other = host.create('other').catch((error: unknown) => error);
  release();
  await slow;
  expect(await other).toMatchObject({ code: 'APP_CAPACITY_EXCEEDED' });
  laterThanRecentUse();
  await expect(host.create('broken')).rejects.toThrow('broken');
  await host.ensureActive('other');
  expect(host.list().map((app) => app.id)).toEqual(['other']);

  const lru = registry({ maxActiveApps: 2 });
  await lru.create('a');
  await lru.create('b');
  laterThanRecentUse();
  lru.touch('a', Date.now());
  await lru.create('c');
  expect(
    lru
      .list()
      .map((app) => app.id)
      .sort(),
  ).toEqual(['a', 'c']);
  expect(lru.getMetrics().capacityEvictions).toBe(1);
});

it('returns an explicit capacity page and logs occupants without evicting connections or residents', async () => {
  const warn = vi.fn();
  const resident = registry({
    maxActiveApps: 1,
    logger: { warn, info: vi.fn(), debug: vi.fn() } as unknown as Logger,
  });
  await resident.create('resident', { tier: 'dedicated' });
  await resident.register('new');
  const request = {
    method: 'GET',
    headers: { accept: 'text/html', 'accept-language': 'en' },
  } as IncomingMessage;
  const response = await activateForRequest(resident, 'new', request, {
    holdMs: 100,
    waitMs: 100,
  });
  expect(response).toBeInstanceOf(Response);
  expect((response as Response).status).toBe(503);
  expect(await (response as Response).text()).toContain(
    'Preview capacity is full',
  );
  expect(resident.isActive('resident')).toBe(true);
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({
      occupants: [
        expect.objectContaining({
          appId: 'resident',
          reasons: expect.arrayContaining(['resident']),
        }),
      ],
    }),
    expect.any(String),
  );
});

it.each(['limit', 'memory'])(
  'keeps idle Apps running when admission hits the %s with capacity eviction disabled',
  async (constraint) => {
    let available = 8192 * MiB;
    const host = registry({
      maxActiveApps: constraint === 'limit' ? 1 : undefined,
      evictIdleOnCapacity: false,
      idleTtlMs: 120_000,
      sampleMemory: () => ({
        heapUsed: 100 * MiB,
        heapLimit: 1280 * MiB,
        rss: 200 * MiB,
        available,
      }),
    });
    await host.create('idle');
    laterThanRecentUse();
    if (constraint === 'memory') available = 200 * MiB;
    expect(host.startCapacity()).toMatchObject({
      canStart: false,
      reason: constraint === 'memory' ? 'memory' : 'maxActiveApps',
    });
    await expect(host.create('new')).rejects.toMatchObject({
      code: 'APP_CAPACITY_EXCEEDED',
    });
    expect(host.isActive('idle')).toBe(true);
    expect(host.getMetrics().capacityEvictions).toBe(0);

    expect(await host.evictIdle(Date.now() + 120_000)).toHaveLength(1);
    available = 8192 * MiB;
    expect(host.startCapacity()).toMatchObject({
      canStart: true,
      reason: null,
    });
    await host.ensureActive('new');
    expect(await host.evict('new')).toBe(true);
  },
);

it('samples live heap on each admission, does not count records and recovers when pressure falls', async () => {
  let heapUsed = 100 * MiB;
  const sampleHeap = vi.fn(() => ({ heapUsed, heapLimit: 1280 * MiB }));
  const host = registry({ sampleHeap });
  for (let i = 0; i < 40; i++) await host.register(`record${i}`);
  await host.create('a');
  await host.create('b');
  await host.create('c');
  heapUsed = 800 * MiB;
  await expect(host.create('d')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.list()).toHaveLength(3);
  expect(host.health().capacity.memorySlots).toBeUndefined();
  heapUsed = 100 * MiB;
  await host.ensureActive('d');
  expect(host.list()).toHaveLength(4);
  expect(sampleHeap.mock.calls.length).toBeGreaterThan(4);
});

it.each([
  ['heap target', { heapUsed: 768 * MiB }],
  ['system reserve', { available: 1280 * MiB }],
  ['RSS budget', { rss: 768 * MiB }],
] as const)(
  'matches actual starts at and below the %s boundary',
  async (_constraint, boundary) => {
    const memory = {
      heapUsed: 100 * MiB,
      heapLimit: 2048 * MiB,
      rss: 400 * MiB,
      available: 8192 * MiB,
      ...boundary,
    };
    const host = registry({
      evictIdleOnCapacity: false,
      memoryBudget: {
        targetRatio: 0.5,
        reserveMb: 1024,
        appMemoryMb: 256,
        rssBudgetMb: 1024,
      },
      sampleMemory: () => memory,
    });
    // Each boundary leaves exactly 256 MiB, then one byte less.
    expect(host.startCapacity()).toEqual({
      canStart: true,
      reason: null,
      availableMemoryBytes: 256 * MiB,
    });
    await host.create('fits');
    if ('heapUsed' in boundary) memory.heapUsed += 1;
    if ('available' in boundary) memory.available -= 1;
    if ('rss' in boundary) memory.rss += 1;
    expect(host.startCapacity()).toEqual({
      canStart: false,
      reason: 'memory',
      availableMemoryBytes: 256 * MiB - 1,
    });
    await expect(host.create('refused')).rejects.toMatchObject({
      code: 'APP_CAPACITY_EXCEEDED',
    });
    expect(host.isActive('fits')).toBe(true);
  },
);

it('serializes cold starts, bounds the queue and cleans a late timed-out runtime without publishing it', async () => {
  vi.useFakeTimers();
  const gate = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  const disposed = vi.fn();
  const factory = vi.fn((definition) => async (runtime) => {
    if (definition.id === 'slow') {
      runtime.registerDisposer('late-runtime', disposed);
      started.resolve();
      await gate.promise;
    }
    return { fetch: () => new Response('ok'), config: new AppConfig() };
  });
  const host = registry({
    memoryBudget: { startupTimeoutMs: 100, maxPendingStarts: 2 },
    resolveFactory: factory,
  });
  const slow = host.create('slow').catch((error: unknown) => error);
  await started.promise;
  expect(host.prepareRotation(true, true)).toBe(false);
  const next = host.create('next');
  await expect(host.create('overflow')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(factory).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(100);
  expect(await slow).toMatchObject({
    message: expect.stringContaining('startup timed out'),
  });
  await next;
  expect(host.isActive('slow')).toBe(false);
  expect(host.isActive('next')).toBe(true);
  gate.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(disposed).toHaveBeenCalledOnce();
  expect(host.isActive('slow')).toBe(false);
  await host.ensureActive('overflow');
});

it('reports its active App limit, null when none is configured', () => {
  expect(registry({ maxActiveApps: 3 }).activeAppLimit()).toBe(3);
  expect(registry({}).activeAppLimit()).toBeNull();
});

it('pauses only unloaded revisions while resident traffic and same-revision restarts continue', async () => {
  const host = registry({ maxActiveApps: 1 });
  await host.create('a');
  await host.evict('a');
  await host.create('b');
  await host.register('new');
  laterThanRecentUse();
  host.pauseNewRevisions();
  await expect(host.ensureActive('new')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(
    (await host.dispatch('b', new Request('http://localhost/b'))).status,
  ).toBe(200);
  expect(host.getMetrics().capacityEvictions).toBe(0);
  laterThanRecentUse();
  await host.ensureActive('a');
  expect(host.isActive('a')).toBe(true);
  expect(host.isActive('b')).toBe(false);
  expect(host.getMetrics().capacityEvictions).toBe(1);
});

it('rejects rotation recovery without evicting an otherwise eligible App', async () => {
  const host = registry({ maxActiveApps: 1 });
  await host.create('healthy');
  await host.register('recovering');
  laterThanRecentUse();
  await expect(
    host.withoutCapacityEviction(() => host.ensureActive('recovering')),
  ).rejects.toMatchObject({ code: 'APP_CAPACITY_EXCEEDED' });
  expect(host.isActive('healthy')).toBe(true);
  expect(host.getMetrics().capacityEvictions).toBe(0);

  // Ordinary admission can reclaim the same idle App outside the recovery scope.
  await host.ensureActive('recovering');
  expect(host.isActive('healthy')).toBe(false);
  expect(host.getMetrics().capacityEvictions).toBe(1);
});

it('does not reclaim an App with a live socket to admit another App', async () => {
  const host = registry({
    maxActiveApps: 1,
    resolveFactory: () => () => ({
      fetch: () => new Response('ok'),
      config: new AppConfig(),
      websocket: () => ({}),
    }),
  });
  await host.create('connected');
  const handle = await host.ensureActiveHandle('connected');
  const events = (await handle.acceptWebSocket!(
    new Request('http://localhost/connected/ws'),
  )) as AppWebSocketEvents;
  const socket = { close: vi.fn() } as unknown as AppWebSocket;
  await events.onOpen!({ type: 'open' }, socket);
  await expect(host.create('new')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.isActive('connected')).toBe(true);
  await events.onClose!(
    { type: 'close', code: 1000, reason: '', wasClean: true },
    socket,
  );
  // The page just closed its socket, so the App was in use moments ago.
  await expect(host.ensureActive('new')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  laterThanRecentUse();
  await host.ensureActive('new');
  expect(host.isActive('connected')).toBe(false);
});

it('answers a newcomer that capacity is full instead of reclaiming an App polled moments ago', async () => {
  const warn = vi.fn();
  const host = registry({
    maxActiveApps: 1,
    logger: { warn, info: vi.fn(), debug: vi.fn() } as unknown as Logger,
  });
  await host.create('polled');
  laterThanRecentUse();
  // A poll a few seconds ago, with no request in flight now.
  host.touch('polled', Date.now() - 5_000);
  await expect(host.create('newcomer')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.isActive('polled')).toBe(true);
  expect(host.getMetrics().capacityEvictions).toBe(0);
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({
      occupants: [{ appId: 'polled', reasons: ['recent'] }],
    }),
    expect.any(String),
  );
  vi.setSystemTime(Date.now() + 61_000);
  await host.ensureActive('newcomer');
  expect(host.isActive('polled')).toBe(false);
  expect(host.getMetrics().capacityEvictions).toBe(1);
});

it('applies admission to stopped reloads, deployments and replacements', async () => {
  const host = registry({ maxActiveApps: 1 });
  await host.create('resident', { tier: 'dedicated' });
  await host.register('stopped');
  await expect(host.reload('stopped')).rejects.toThrow('capacity exceeded');
  await expect(host.deploy('stopped')).rejects.toThrow('capacity exceeded');
  await expect(
    host.replaceDefinition(
      { ...host.definition('stopped')!, desiredVersion: 'next' },
      { activate: true },
    ),
  ).rejects.toThrow('capacity exceeded');
  expect(host.list().map((app) => app.id)).toEqual(['resident']);
});

it('rejects a replacement before stopping the serving version when memory is insufficient', async () => {
  let heapUsed = 100 * MiB;
  const host = registry({
    sampleHeap: () => ({ heapUsed, heapLimit: 1280 * MiB }),
  });
  await host.create('a', { desiredVersion: 'v1' });
  heapUsed = 800 * MiB;
  await expect(host.deploy('a', { version: 'v2' })).rejects.toThrow(
    'current runtime kept serving',
  );
  expect(host.requireSnapshot('a').desiredVersion).toBe('v1');
  expect(
    (await host.dispatch('a', new Request('http://localhost/a'))).status,
  ).toBe(200);
});

it('cancels dormant artifact preparation at the startup deadline and protects its remaining cleanup', async () => {
  vi.useFakeTimers();
  const entered = Promise.withResolvers<void>();
  const cancelled = Promise.withResolvers<void>();
  const cleaned = Promise.withResolvers<void>();
  const host = registry({
    memoryBudget: { startupTimeoutMs: 100 },
    dormancy: {
      hibernate: async () => {},
      materialize: async () => {
        const signal = deploymentSignal()!;
        entered.resolve();
        await new Promise<void>((resolve) =>
          signal.addEventListener('abort', () => resolve(), { once: true }),
        );
        cancelled.resolve();
        await cleaned.promise;
        signal.throwIfAborted();
      },
    },
  });
  await host.register('sleep');
  host.markDormant('sleep');
  const start = host.ensureActive('sleep').catch((error: unknown) => error);
  await entered.promise;
  await vi.advanceTimersByTimeAsync(100);
  await cancelled.promise;
  expect(await start).toMatchObject({
    message: expect.stringContaining('startup timed out'),
  });
  expect(host.prepareRotation(false)).toBe(false);
  cleaned.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(host.prepareRotation(false)).toBe(true);
});

it('defaults to no extra system reserve while retaining 320 MiB headroom and heap admission', async () => {
  let available = 320 * MiB - 1;
  let heapUsed = 100 * MiB;
  const host = registry({
    sampleMemory: () => ({
      heapUsed,
      heapLimit: 2240 * MiB,
      rss: 400 * MiB,
      available,
    }),
  });
  await expect(host.create('a')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  available = 320 * MiB;
  await host.ensureActive('a');
  expect(host.isActive('a')).toBe(true);
  expect(host.capacity().appMemory).toBe(320 * MiB);
  heapUsed = 1300 * MiB;
  await expect(host.create('b')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
});

it('keeps ingress gated until existing responses complete or the configured drain expires', async () => {
  vi.useFakeTimers();
  const host = registry();
  const release = host.enterRequest()!;
  expect(host.prepareRotation(true, true)).toBe(true);
  expect(host.enterRequest()).toBeNull();
  let finished = false;
  const draining = host.drainIngress(100).then(() => {
    finished = true;
  });
  await vi.advanceTimersByTimeAsync(99);
  expect(finished).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await draining;
  expect(finished).toBe(true);
  release();
  host.resumeAfterRotationFailure();
  const disconnect = host.enterRequest(true)!;
  const releaseNext = host.enterRequest()!;
  expect(host.prepareRotation(false, true)).toBe(false);
  expect(host.prepareRotation(true, true)).toBe(true);
  const completes = host.drainIngress(100);
  await vi.advanceTimersByTimeAsync(50);
  expect(vi.getTimerCount()).toBe(1);
  releaseNext();
  expect(vi.getTimerCount()).toBe(0);
  expect(await completes).toBe(true);
  disconnect();
});

it.each([401, 403])(
  'does not treat a denied WebSocket handshake (%i) as activity',
  async (status) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const host = registry({
      idleTtlMs: 100,
      resolveFactory: () => () => ({
        config: new AppConfig(),
        fetch: () => new Response('ok'),
        websocket: () => new Response('denied', { status }),
      }),
    });
    await host.create('a');
    const lastAccess = host.lastAccessedAt('a');
    vi.setSystemTime(Date.now() + 101);
    const handle = await host.ensureActiveHandle('a');
    expect(
      await handle.acceptWebSocket!(new Request('http://localhost/a/ws')),
    ).toBeInstanceOf(Response);
    expect(host.lastAccessedAt('a')).toBe(lastAccess);
    await host.sweep();
    expect(host.isActive('a')).toBe(false);
  },
);

it('protects an unfinished request and starts the idle interval at its successful completion', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const gate = Promise.withResolvers<Response>();
  const entered = Promise.withResolvers<void>();
  const host = registry({
    idleTtlMs: 100,
    resolveFactory: () => () => ({
      config: new AppConfig(),
      fetch: () => {
        entered.resolve();
        return gate.promise;
      },
    }),
  });
  await host.create('a');
  const request = host.dispatch('a', new Request('http://localhost/a'));
  await entered.promise;
  vi.setSystemTime(Date.now() + 200);
  await host.sweep();
  expect(host.isActive('a')).toBe(true);
  expect(host.requireSnapshot('a').activeRequests).toBe(1);
  gate.resolve(new Response('ok'));
  await request;
  const finishedAt = Date.now();
  expect(host.lastAccessedAt('a')).toBe(finishedAt);
  await host.sweep(finishedAt + 99);
  expect(host.isActive('a')).toBe(true);
  await host.sweep(finishedAt + 101);
  expect(host.isActive('a')).toBe(false);
});

it('reports why running Apps hold capacity and why a refused start waits, until it starts or a minute passes', async () => {
  let heapUsed = 100 * MiB;
  const host = registry({
    maxActiveApps: 2,
    sampleMemory: () => ({
      heapUsed,
      heapLimit: 1280 * MiB,
      rss: 200 * MiB,
      available: 8192 * MiB,
    }),
  });
  await host.create('resident', { tier: 'dedicated' });
  await host.create('idle');
  await host.register('stopped');
  expect(host.lifecycle('resident')).toMatchObject({
    state: 'running',
    holds: expect.arrayContaining(['resident', 'busy']),
  });
  expect(host.lifecycle('idle')).toMatchObject({
    state: 'running',
    holds: ['recent'],
  });
  expect(host.lifecycle('stopped')).toEqual(
    expect.not.objectContaining({ holds: expect.anything() }),
  );

  // The count limit: the recently used App is not reclaimed, so the start waits for capacity.
  await expect(host.ensureActive('stopped')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.lifecycle('stopped')).toMatchObject({
    state: 'stopped',
    waiting: 'capacity',
  });

  // Memory: the idle App is reclaimed, yet the heap is still above the budget.
  laterThanRecentUse();
  expect(host.lifecycle('idle')?.holds).toBeUndefined();
  heapUsed = 1000 * MiB;
  await expect(host.ensureActive('stopped')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.lifecycle('stopped')?.waiting).toBe('memory');

  // A successful start clears it.
  heapUsed = 100 * MiB;
  await host.ensureActive('stopped');
  expect(host.lifecycle('stopped')).toMatchObject({ state: 'running' });
  expect(host.lifecycle('stopped')?.waiting).toBeUndefined();

  // A rotation pending: new code waits for the Host to be recycled, and the mark lapses after a minute.
  await host.register('fresh');
  host.pauseNewRevisions();
  expect(host.startCapacity()).toMatchObject({
    canStart: false,
    reason: 'memory',
  });
  await expect(host.ensureActive('fresh')).rejects.toMatchObject({
    code: 'APP_CAPACITY_EXCEEDED',
  });
  expect(host.lifecycle('fresh')?.waiting).toBe('recycle');
  vi.setSystemTime(Date.now() + 61_000);
  expect(host.lifecycle('fresh')?.waiting).toBeUndefined();
});

it('counts only inactive in-process revisions and requires sustained memory pressure in the same process', async () => {
  const host = registry();
  await host.create('a');
  expect(host.inactiveRevisions()).toBe(0);
  await host.evict('a');
  expect(host.inactiveRevisions()).toBe(1);
  const counters = {
    ...host.getMetrics(),
    inactiveRevisions: host.inactiveRevisions(),
    startCapacity: {
      canStart: false,
      reason: 'memory' as const,
      availableMemoryBytes: 0,
    },
  };
  const enabled = { enabled: true, revision: 1 };
  const sample = (
    now: number,
    previous?: ReturnType<typeof sampleRotationPressure>,
  ) => sampleRotationPressure(enabled, 'a', counters, now, previous);
  const first = sample(0);
  expect(sample(9999, first)?.count).toBe(1);
  const second = sample(10000, first);
  expect(sample(20000, second)?.count).toBe(3);
  expect(
    sampleRotationPressure(enabled, 'b', counters, 20000, second)?.count,
  ).toBe(1);
  expect(
    sampleRotationPressure(
      { ...enabled, enabled: false },
      'a',
      counters,
      20000,
      second,
    ),
  ).toBeUndefined();
  for (const override of [
    { inactiveRevisions: 0 },
    { rotationPending: true },
    { startCapacity: host.startCapacity() },
    {
      startCapacity: {
        ...counters.startCapacity,
        reason: 'maxActiveApps' as const,
      },
    },
  ])
    expect(
      sampleRotationPressure(
        enabled,
        'a',
        { ...counters, ...override },
        20000,
        second,
      ),
    ).toBeUndefined();
  await host.ensureActive('a');
  expect(host.inactiveRevisions()).toBe(0);
  expect(rotationLimit([0], 899999)).toBe('cooldown');
  expect(rotationLimit([0], 900000)).toBeUndefined();
  expect(rotationLimit([0, 900000], 3599999)).toBe('limit');
  expect(rotationLimit([0, 900000], 3600000)).toBeUndefined();
});
