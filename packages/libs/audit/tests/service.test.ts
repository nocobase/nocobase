import * as fileDriver from '../src/file-transport.js';
import { expect, it, vi } from 'vitest';

import type { AuditEvent } from '../src/index.js';
import { AuditCoordinator } from '../src/service.js';

it('delivers in parallel, isolates mutation and failures, and closes every instance', async () => {
  const coordinator = new AuditCoordinator(vi.fn());
  const blocked = Promise.withResolvers<void>();
  const observed = Promise.withResolvers<AuditEvent>();
  const close = vi.fn();
  coordinator.registerDriver({
    name: 'test',
    createTransport: (_options, { name }) => ({
      close,
      write: async (event) => {
        if (name === 'slow') {
          (event.request as { data: string }).data = 'changed';
          await blocked.promise;
          throw new Error('write failure');
        }
        observed.resolve(event);
      },
    }),
  });
  await coordinator.start(
    {
      enabled: true,
      transports: { slow: { driver: 'test' }, parallel: { driver: 'test' } },
    },
    { storageDir: '/test/audit/storage' },
  );
  const writing = coordinator.record({
    requestId: 'example',
    action: 'save',
    resource: 'settings',
    operationName: 'Save settings',
    actor: { type: 'anonymous' },
    roles: [],
    targets: [],
    status: 200,
    outcome: 'success',
    durationMs: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    request: { data: 'original' },
  });
  try {
    await expect(observed.promise).resolves.toMatchObject({
      request: { data: 'original' },
    });
    blocked.resolve();
    await writing;
  } finally {
    blocked.resolve();
    await coordinator.close();
  }
  expect(close).toHaveBeenCalledTimes(2);
});

it('refuses unknown active destinations and aborts timed-out writes', async () => {
  const report = vi.fn();
  const coordinator = new AuditCoordinator(report);
  const paths = { storageDir: '/test/audit/storage' };
  await expect(
    coordinator.start(
      {
        enabled: true,
        transports: { history: { driver: 'unknown' } },
      },
      paths,
    ),
  ).rejects.toThrow('unregistered driver');
  await coordinator.close();

  const unconfigured = new AuditCoordinator(report);
  await expect(unconfigured.start({ enabled: true }, paths)).resolves.toBe(
    false,
  );
  await unconfigured.close();

  const bounded = new AuditCoordinator(report);
  const abort = vi.fn();
  bounded.registerDriver({
    name: 'blocked',
    createTransport: () => ({
      write: (_event, { signal }) =>
        new Promise<void>((resolve) => {
          signal.addEventListener(
            'abort',
            () => {
              abort();
              resolve();
            },
            { once: true },
          );
        }),
    }),
  });
  await bounded.start(
    { enabled: true, transports: { slow: { driver: 'blocked' } } },
    paths,
  );
  await bounded.record({
    requestId: 'example',
    action: 'save',
    resource: 'settings',
    operationName: 'Save settings',
    actor: { type: 'anonymous' },
    roles: [],
    targets: [],
    status: 200,
    outcome: 'success',
    durationMs: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
  });
  expect(abort).toHaveBeenCalledOnce();
  expect(report).toHaveBeenCalledWith('Could not write audit event.', 'slow', {
    code: 'TIMEOUT',
    failed: 1,
  });
  await bounded.close();
});

it('reports every failed write and dropped event once per minute per destination, with safe codes only', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  const report = vi.fn();
  const coordinator = new AuditCoordinator(report);
  let release = Promise.withResolvers<void>();
  let failure: unknown = Object.assign(new Error('EACCES: /private/path'), {
    code: 'EACCES',
  });
  coordinator.registerDriver({
    name: 'test',
    createTransport: (_options, { name }) => ({
      write: async () => {
        if (name === 'denied') throw failure;
        await release.promise;
      },
    }),
  });
  const event = {
    requestId: 'example',
    action: 'save',
    resource: 'settings',
    operationName: 'Save settings',
    actor: { type: 'anonymous' },
    roles: [],
    targets: [],
    status: 200,
    outcome: 'success',
    durationMs: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
  } as const;
  const burst = async (count: number) => {
    const writes = Array.from({ length: count }, () =>
      coordinator.record(event),
    );
    release.resolve();
    await Promise.all(writes);
    release = Promise.withResolvers<void>();
  };
  const calls = (destination: string) =>
    report.mock.calls.filter(([, name]) => name === destination);
  try {
    await coordinator.start(
      {
        enabled: true,
        transports: {
          denied: { driver: 'test' },
          stalled: { driver: 'test' },
        },
      },
      { storageDir: '/test/audit/storage' },
    );
    await burst(70);
    // The first problem is reported at once; the rest of the minute waits.
    expect(calls('stalled')).toEqual([
      [
        'Audit destination has too many pending writes; events were dropped.',
        'stalled',
        { level: 'warn', dropped: 1 },
      ],
    ]);
    expect(calls('denied')).toEqual([
      [
        'Audit destination has too many pending writes; events were dropped.',
        'denied',
        { level: 'warn', dropped: 1 },
      ],
      ['Could not write audit event.', 'denied', { code: 'EACCES', failed: 1 }],
    ]);
    failure = Object.assign(new Error('rejected'), {
      code: 'Bearer secret-token-value',
    });
    await burst(3);
    expect(calls('stalled')).toHaveLength(1);
    expect(calls('denied')).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls('stalled').slice(1)).toEqual([
      [
        'Audit destination has too many pending writes; events were dropped.',
        'stalled',
        { level: 'warn', dropped: 5 },
      ],
    ]);
    expect(calls('denied').slice(2)).toEqual([
      [
        'Audit destination has too many pending writes; events were dropped.',
        'denied',
        { level: 'warn', dropped: 5 },
      ],
      [
        'Could not write audit event.',
        'denied',
        { code: 'UNKNOWN', failed: 66 },
      ],
    ]);
    failure = { code: 42 };
    await burst(1);
  } finally {
    release.resolve();
    await coordinator.close();
    vi.useRealTimers();
  }
  // Shutdown reports what the current interval held back.
  expect(calls('denied').at(-1)).toEqual([
    'Could not write audit event.',
    'denied',
    { code: '42', failed: 1 },
  ]);
  expect(JSON.stringify(report.mock.calls)).not.toMatch(
    /private\/path|secret-token/u,
  );
});

it('closes transports if the file destination cannot be prepared', async () => {
  const driver = fileDriver.createFileAuditDriver();
  vi.spyOn(driver, 'prepare').mockRejectedValue(new Error('prepare failed'));
  vi.spyOn(fileDriver, 'createFileAuditDriver').mockReturnValueOnce(driver);
  const coordinator = new AuditCoordinator(vi.fn());
  const close = vi.fn();
  coordinator.registerDriver({
    name: 'test',
    createTransport: () => ({ write: vi.fn(), close }),
  });
  await expect(
    coordinator.start(
      {
        enabled: true,
        transports: {
          other: { driver: 'test' },
          disk: { driver: 'file', options: { path: 'audit.jsonl' } },
        },
      },
      { storageDir: import.meta.dirname },
    ),
  ).rejects.toThrow('prepare failed');
  expect(close).toHaveBeenCalledOnce();
});
