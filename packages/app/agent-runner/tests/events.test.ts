import { readFileSync, statSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '../src/lib/http.ts';
import {
  HEADERS,
  MAX_EVENT_TOOL_LENGTH,
  RunEventSchema,
} from '../src/protocol/index.ts';
import { EventSpool, spoolPaths } from '../src/core/events.ts';
import { FakeServer, waitFor } from './fake-server.ts';
import { removeDir, tempDir } from './helpers.ts';

describe('event spool', () => {
  const server = new FakeServer();
  const runsDir = tempDir('nocobase-runner-spool-');
  let client: ApiClient;
  const runnerKey = 'test-runner-header-value';

  beforeAll(async () => {
    server.app.post('/gateway-error/:status', (c) => {
      const status = c.req.param('status') === '502' ? 502 : 413;
      const title = status === 502 ? 'Bad Gateway' : 'Payload Too Large';
      return c.html(
        `<html><head><title>${title}\n${runnerKey} ${'x'.repeat(250)} tail</title></head>` +
          '<body>Reflected request details</body></html>',
        status,
        { server: 'nginx/1.25.3' },
      );
    });
    await server.listen();
    server.registrationTokens.add('t');
    server.runners.set('r1', {
      id: 'r1',
      key: 'k1',
      revoked: false,
      heartbeats: [],
      register: { features: [] } as never,
    });
    client = new ApiClient({
      server: server.url,
      headers: { [HEADERS.runnerKey]: 'k1' },
    });
  });
  afterAll(async () => {
    await server.close();
    removeDir(runsDir);
  });

  const claimed = (): string => {
    const run = server.enqueue();
    run.status = 'running';
    run.runnerId = 'r1';
    return run.payload.run.id;
  };

  const timeoutModes = [
    'blocked',
    'slow',
    'per-event',
    'large',
    'limited',
    'queued',
    'latency',
    'offline',
    'recover',
    'disconnect',
  ] as const;
  it.each(timeoutModes)(
    'handles conversation upload timeouts: %s',
    async (mode) => {
      const backlogs: Partial<
        Record<typeof mode, { count: number; kb: number; kbps: number }>
      > = {
        'per-event': { count: 400, kb: 0, kbps: 0 },
        large: { count: 60, kb: 32, kbps: 100 },
        limited: { count: 200, kb: 2, kbps: 30 },
        queued: { count: 400, kb: 2, kbps: 100 },
      };
      const backlog = backlogs[mode];
      let afterPrefix: { size: number; timeout: number } | undefined;
      let deadline: AbortController;
      let limit: number;
      const timer = vi
        .spyOn(AbortSignal, 'timeout')
        .mockImplementation((ms) => {
          limit = ms;
          deadline = new AbortController();
          return deadline.signal;
        });
      const attempts: number[][] = [];
      const received: number[] = [];
      let probes = 0;
      const probe = async () => {
        probes++;
        if (mode === 'latency') vi.setSystemTime(Date.now() + 21);
        return mode !== 'offline' && !(mode === 'disconnect' && probes === 2);
      };
      const signal = new AbortController().signal;
      const spool = EventSpool.open({
        runsDir,
        runId: 'timeout-' + mode,
        firstSeq: 1,
        conversation: { probe, signal: () => signal },
        client: new ApiClient({
          server: server.url,
          headers: {},
          fetch: async (_, request) => {
            const { events } = JSON.parse(String(request?.body)) as {
              events: { seq: number }[];
            };
            const batch = events.map((e) => e.seq);
            attempts.push(batch);
            let duration = 8_000;
            if (backlog) {
              duration = backlog.kbps
                ? Math.ceil(
                    (Buffer.byteLength(String(request?.body)) * 1000) /
                      (backlog.kbps * 1024),
                  )
                : batch.length * 50;
            }
            if (mode === 'latency') {
              duration = batch.includes(3) ? Infinity : 21;
              if (received.length === 2)
                afterPrefix ??= { size: batch.length, timeout: limit };
            }
            const timed = backlog || mode === 'slow' || mode === 'latency';
            if (timed) vi.setSystemTime(Date.now() + Math.min(duration, limit));
            const hang =
              mode === 'blocked'
                ? batch.includes(1)
                : timed
                  ? limit < duration
                  : attempts.length <= (mode === 'disconnect' ? 3 : 2);
            if (hang) {
              deadline.abort();
              request?.signal?.throwIfAborted();
            }
            received.push(...batch);
            return Response.json({});
          },
        }),
      });
      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        if (backlog || mode === 'latency') {
          const content = 'x'.repeat((backlog?.kb ?? 1) * 1024);
          const expected = Array.from(
            { length: backlog?.count ?? 200 },
            () => spool.push({ type: 'text', content }).seq,
          );
          vi.setSystemTime(0);
          const budget = backlog ? 30_000 : 45_000;
          while (spool.size && Date.now() < budget) {
            await spool.flush();
            if (spool.size) vi.setSystemTime(Date.now() + 500);
          }
          expect(Date.now()).toBeLessThan(budget);
          if (mode === 'latency') {
            expect(afterPrefix).toEqual({ size: 4, timeout: 2_000 });
            expect(received).toEqual(expected.filter((seq) => seq !== 3));
            expect(spool.undeliveredEvents).toBe(1);
            return;
          }
          expect(received).toEqual(expected);
          expect(spool.undeliveredEvents).toBe(0);
          return;
        }
        spool.push({ type: 'text', content: 'first' });
        if (mode === 'blocked' || mode === 'offline' || mode === 'slow')
          spool.push({ type: 'text', content: 'next' });
        for (let i = 0; i < 5 && spool.size; i++) {
          vi.setSystemTime(i * 10_000);
          await spool.flush();
        }
        expect(probes).toBeGreaterThan(0);
        if (mode === 'blocked') {
          expect(attempts).toEqual([[1, 2], [1, 2], [1], [1], [2]]);
          expect(received).toEqual([2]);
          expect(spool.undeliveredEvents).toBe(1);
        } else {
          expect(received).toEqual(
            mode === 'offline' || mode === 'slow' ? [1, 2] : [1],
          );
          if (mode === 'slow')
            expect(attempts).toEqual([[1, 2], [1, 2], [1], [1], [2]]);
          expect(spool.undeliveredEvents).toBe(0);
          if (mode === 'offline')
            expect(attempts.every((batch) => batch.length === 2)).toBe(true);
        }
      } finally {
        timer.mockRestore();
        vi.useRealTimers();
      }
    },
  );

  it.each([
    'keyword',
    'size',
    'path',
    'offline',
    'recover',
    'mixed',
    'studio',
  ] as const)(
    'isolates conversation failures only after a healthy probe: %s',
    async (mode) => {
      const received: number[] = [];
      const attempts: number[][] = [];
      const probe = vi.fn(() => Promise.resolve(mode !== 'offline'));
      const signal = new AbortController().signal;
      const spool = EventSpool.open({
        runsDir,
        runId: mode,
        firstSeq: 1,
        conversation: { probe, signal: () => signal },
        client: new ApiClient({
          server: server.url,
          headers: {},
          fetch: async (_, request) => {
            const events = (
              JSON.parse(String(request?.body)) as {
                events: { seq: number; content: string }[];
              }
            ).events;
            const seqs = events.map((e) => e.seq);
            attempts.push(seqs);
            if (mode === 'studio' && Date.now() < 3000)
              return Response.json(
                {
                  error: {
                    code: 503,
                    status: 'UNAVAILABLE',
                    reason: 'UNAVAILABLE',
                    domain: 'agents',
                    message: 'Database unavailable',
                  },
                },
                { status: 503 },
              );
            if (
              mode === 'offline'
                ? Date.now() < 10_000
                : mode === 'recover'
                  ? probe.mock.calls.length === 0
                  : mode === 'path' ||
                    events.some((e) => e.content === 'blocked')
            )
              return new Response(null, {
                status: mode === 'size' ? 413 : 502,
              });
            received.push(...seqs);
            return Response.json({});
          },
        }),
      });
      const blocked =
        mode === 'mixed' ? [1, 2, 3, 5] : mode === 'studio' ? [] : [3];
      for (let i = 1; i <= (mode === 'recover' ? 1 : 8); i++)
        spool.push({
          type: 'text',
          content: blocked.includes(i) ? 'blocked' : 'ok',
        });
      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        for (let ms = 0; ms <= 30_000 && spool.size; ms += 500) {
          vi.setSystemTime(ms);
          await spool.flush();
        }
        if (mode === 'studio') expect(probe).not.toHaveBeenCalled();
        else expect(probe).toHaveBeenCalled();
        if (mode === 'recover') {
          expect(attempts).toEqual([[1], [1], [1]]);
          expect(received).toEqual([1]);
          expect(spool.undeliveredEvents).toBe(0);
        } else if (mode === 'mixed') {
          expect(received).toEqual([4, 6, 7, 8]);
          expect(spool.undeliveredEvents).toBe(4);
        } else if (mode === 'offline' || mode === 'studio') {
          expect(attempts.every((batch) => batch.length === 8)).toBe(true);
          expect(received).toHaveLength(8);
          expect(spool.undeliveredEvents).toBe(0);
        } else if (mode === 'path') {
          expect(spool.size).toBe(5);
          expect(spool.undeliveredEvents).toBe(8);
          expect(attempts.at(-1)).toEqual([4]);
        } else {
          expect(attempts.slice(0, 3).map((batch) => batch.length)).toEqual([
            8, 8, 4,
          ]);
          expect(received).toEqual([1, 2, 4, 5, 6, 7, 8]);
          expect(spool.undeliveredEvents).toBe(1);
          expect(readFileSync(spoolPaths(runsDir, mode).ack, 'utf8')).toBe('8');
        }
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it('numbers events from the attempt.s first seq and writes them to a 0600 spool before sending', () => {
    const spool = EventSpool.open({
      runsDir,
      runId: 'local',
      client,
      firstSeq: 1_000_001,
    });
    expect(spool.push({ type: 'text', content: 'a' }).seq).toBe(1_000_001);
    const file = spoolPaths(runsDir, 'local').spool;
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(readFileSync(file, 'utf8')).toContain('"seq":1000001');
  });

  it('truncates content over 64 KB and marks it', () => {
    const spool = EventSpool.open({
      runsDir,
      runId: 'big',
      client,
      firstSeq: 1,
    });
    const event = spool.push({
      type: 'toolResult',
      output: 'x'.repeat(70_000),
    });
    expect(event.output).toHaveLength(64 * 1024);
    expect(event.meta).toEqual({ truncated: true });
  });

  it.each([
    ['x'.repeat(500), 'x'.repeat(199) + '…'],
    ['界'.repeat(500), '界'.repeat(199) + '…'],
    ['💡'.repeat(101), '💡'.repeat(99) + '…'],
  ])(
    'shortens a long tool title without breaking Unicode',
    (tool, expected) => {
      const spool = EventSpool.open({
        runsDir,
        runId: 'long-tool',
        client,
        firstSeq: 1,
      });
      const input = { command: tool };
      const event = spool.push({
        type: 'toolUse',
        tool,
        input,
        meta: { toolUseId: 'call-1' },
      });
      expect(RunEventSchema.parse(event)).toMatchObject({
        tool: expected,
        input,
        meta: { toolUseId: 'call-1', truncated: true },
      });
      const boundary = '💡'.repeat(MAX_EVENT_TOOL_LENGTH / 2);
      expect(spool.push({ type: 'toolUse', tool: boundary }).tool).toBe(
        boundary,
      );
    },
  );

  it('sends batches of at most 200 and keeps everything across failures', async () => {
    const runId = claimed();
    const spool = EventSpool.open({
      runsDir,
      runId,
      client,
      firstSeq: 1,
      flushIntervalMs: 20,
    });
    server.eventsDown = true;
    for (let index = 0; index < 450; index += 1)
      spool.push({ type: 'text', content: `e${index}` });
    spool.start();
    await waitFor(() => server.eventsFailures > 0, 5_000, 'a failed send');
    expect(spool.size).toBe(450);
    server.eventsDown = false;
    expect(await spool.drain(10_000)).toBe(true);
    expect(server.events(runId).map((event) => event.seq)).toEqual(
      Array.from({ length: 450 }, (_, i) => i + 1),
    );
    expect(server.run(runId).eventRequests).toBeGreaterThanOrEqual(3);
    spool.stop();
  });

  it('resumes unacknowledged events from disk in a new process', async () => {
    const runId = claimed();
    server.eventsDown = true;
    const first = EventSpool.open({ runsDir, runId, client, firstSeq: 1 });
    first.push({ type: 'text', content: 'one' });
    first.push({ type: 'text', content: 'two' });
    await first.flush();
    server.eventsDown = false;
    const second = EventSpool.open({ runsDir, runId, client, firstSeq: 1 });
    expect(second.size).toBe(2);
    expect(second.push({ type: 'text', content: 'three' }).seq).toBe(3);
    expect(await second.drain(5_000)).toBe(true);
    expect(server.events(runId).map((event) => event.content)).toEqual([
      'one',
      'two',
      'three',
    ]);
    const third = EventSpool.open({ runsDir, runId, client, firstSeq: 1 });
    expect(third.size).toBe(0);
  });

  it('stops on a non-retryable answer and reports it', async () => {
    const runId = claimed();
    server.loseLease(runId);
    let fatal = '';
    const spool = EventSpool.open({
      runsDir,
      runId,
      client,
      firstSeq: 1,
      onFatal: (error) => (fatal = error.reason),
    });
    spool.push({ type: 'text', content: 'x' });
    expect(await spool.drain(2_000)).toBe(false);
    expect(fatal).toBe('LEASE_LOST');
  });

  it.each([
    { status: 502, title: 'Bad Gateway', transient: true },
    { status: 413, title: 'Payload Too Large', transient: false },
  ])('logs a redacted gateway response for HTTP $status', async (test) => {
    const messages: string[] = [];
    const spool = EventSpool.open({
      runsDir,
      runId: `gateway-${test.status}`,
      route: `/gateway-error/${test.status}`,
      client: new ApiClient({
        server: server.url,
        headers: { [HEADERS.runnerKey]: runnerKey },
      }),
      firstSeq: 1,
      log: (message) => messages.push(message),
    });

    spool.push({ type: 'text', content: 'test' });
    await spool.flush();

    expect(spool.size).toBe(1);
    expect(spool.failure?.status).toBe(
      test.transient ? undefined : test.status,
    );
    expect(messages).toHaveLength(1);
    const message = messages[0];
    expect(message).toContain(`answered ${test.status} (server="nginx/1.25.3"`);
    const preview = /body="([^"]*)"/u.exec(message)?.[1];
    expect(preview).toHaveLength(200);
    expect(preview).toMatch(
      new RegExp(`^${test.title} \\[REDACTED\\] x+…$`, 'u'),
    );
    expect(message).not.toContain('Reflected request details');
  });
});
