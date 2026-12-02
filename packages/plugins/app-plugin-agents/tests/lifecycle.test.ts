import { REDACTED, type RunEvent } from '@nocobase/agent-protocol';
import type { Knex } from 'knex';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRunnerReports } from '../server/core/runs/lifecycle.js';
import { eventsRepo } from '../server/core/runs/run.store.js';
import {
  claim,
  claimRepeatedly,
  createHarness,
  type Harness,
  type RegisteredRunner,
} from './harness.js';

const start = {
  workDir: '/work/SMP-1',
  adapter: { kind: 'claude' },
  acceptsInput: true,
};

function textEvents(count: number, at: string): RunEvent[] {
  return Array.from({ length: count }, (_, index) => ({
    seq: index + 1,
    at,
    type: 'text',
    content: `Event ${index + 1}`,
  }));
}

function isEventInsert({ sql }: { sql: string }): boolean {
  return /^insert\s+into\s+[^\s(]*ag_run_events/i.test(sql);
}

describe('run lifecycle', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  async function claimed(): Promise<{
    runner: RegisteredRunner;
    runId: string;
    token: string;
    inputIds: string[];
  }> {
    const agentId = await h.createAgent();
    await h.enqueue(agentId, '1');
    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    return {
      runner,
      runId: payload.run.id,
      token: payload.cli.credential.content.token,
      inputIds: payload.inputs.map((input: { id: string }) => input.id),
    };
  }

  const post = (
    runner: RegisteredRunner,
    runId: string,
    action: string,
    body: unknown = {},
  ) =>
    h.request('POST', `/agents/runners/runs/${runId}/${action}`, {
      runnerKey: runner.key,
      body,
    });

  it.each([
    ['checkoutFailed', 'authFailed'],
    ['checkoutFailed', 'hostKeyMismatch'],
    ['prepareNetwork', 'unreachable'],
    ['checkoutFailed', 'arbitrary metadata'],
  ])(
    'keeps the validated SSH cause of %s (%s) in the run result',
    async (reason, gitSshFailure) => {
      h = await createHarness();
      const agentId = await h.createAgent({ maxAttempts: 1 });
      const runId = await h.enqueue(agentId);
      const runner = await h.registerRunner();
      const [payload] = await claim(h, runner);
      expect(
        (
          await post(runner, runId, 'events', {
            events: [
              {
                seq: payload.run.firstSeq,
                at: '2026-10-01T00:00:01.000Z',
                type: 'error',
                meta: { phase: 'dirs', gitSshFailure },
              },
            ],
          })
        ).status,
      ).toBe(200);
      expect((await post(runner, runId, 'fail', { reason })).body.data).toEqual(
        {
          status: 'failed',
        },
      );
      expect(await h.services.runs.get(runId)).toMatchObject({
        status: 'failed',
        failureReason: reason,
        failureParams:
          gitSshFailure === 'arbitrary metadata' ? null : { gitSshFailure },
      });
    },
  );

  it('clears an SSH preparation error when it retries the run', async () => {
    h = await createHarness();
    const runId = await h.enqueue(await h.createAgent({ maxAttempts: 2 }));
    const runner = await h.registerRunner();
    const [first] = await claim(h, runner);
    expect(
      (
        await post(runner, runId, 'events', {
          events: [
            {
              seq: first.run.firstSeq,
              at: '2026-10-01T00:00:01.000Z',
              type: 'error',
              meta: { phase: 'dirs', gitSshFailure: 'unreachable' },
            },
          ],
        })
      ).status,
    ).toBe(200);
    expect(
      (await post(runner, runId, 'fail', { reason: 'prepareNetwork' })).body
        .data,
    ).toMatchObject({
      status: 'queued',
    });
    h.clock.advance(60_000);
    const [second] = await claim(h, runner);
    expect(second.run.attempt).toBe(2);
    expect(
      (await post(runner, runId, 'fail', { reason: 'checkoutFailed' })).body
        .data,
    ).toEqual({
      status: 'failed',
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      failureReason: 'checkoutFailed',
      failureParams: null,
    });
  });

  it.each([
    ['sshPushRejected', { gitSshFailure: 'pushRejected' }],
    ['rejected', null],
  ])(
    'records push failure %s without changing the run status',
    async (reason, failureParams) => {
      h = await createHarness();
      const { runner, runId, inputIds } = await claimed();
      expect((await post(runner, runId, 'start', start)).status).toBe(200);
      expect(
        (
          await post(runner, runId, 'complete', {
            summary: 'done',
            handledInputIds: inputIds,
            repos: [
              {
                url: 'git@example.test:org/repo.git',
                branch: 'agent/SMP-1',
                pushed: false,
                failure: { reason, message: 'Push rejected.' },
              },
            ],
          })
        ).body.data,
      ).toEqual({ status: 'completed' });
      expect(await h.services.runs.detail(runId)).toMatchObject({
        status: 'completed',
        failureReason: null,
        failureParams,
        repos: [{ pushed: false, failure: { reason } }],
      });
    },
  );

  it.each(['complete', 'fail', 'cancelAck'])(
    'remembers a replacement session after %s and resumes it on the next claim',
    async (action) => {
      h = await createHarness();
      const agentId = await h.createAgent();
      const runner = await h.registerRunner();
      await h.enqueue(agentId);
      const [first] = await claim(h, runner);
      await post(runner, first.run.id, 'start', start);
      expect(
        (
          await post(runner, first.run.id, 'complete', {
            summary: 'done',
            handledInputIds: first.inputs.map((i: { id: string }) => i.id),
            sessionId: 'old-session',
          })
        ).status,
      ).toBe(200);
      await h.enqueue(agentId);
      const [second] = await claim(h, runner);
      expect(second.prompt.resumeSessionId).toBe('old-session');
      await post(runner, second.run.id, 'start', start);
      if (action === 'cancelAck')
        await h.services.runs.cancel(second.run.id, 'owner');
      expect(
        (
          await post(runner, second.run.id, action, {
            summary: 'done',
            reason: 'unknown',
            handledInputIds: second.inputs.map((i: { id: string }) => i.id),
            sessionId: 'replacement-session',
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await h.database
            .connection()
            .repository<{ sessionId: string }>('agRuns')
            .findOne({ filter: { id: second.run.id } })
        )?.sessionId,
      ).toBe('replacement-session');
      await h.enqueue(agentId);
      const [third] = await claim(h, runner);
      expect(third.prompt).toMatchObject({
        session: 'resume',
        resumeSessionId: 'replacement-session',
      });
      const rows = await h.database
        .connection()
        .repository<{ sessionId: string }>('agSessions')
        .findMany({ filter: { agentId } });
      expect(rows).toHaveLength(1);
      expect(rows[0].sessionId).toBe('replacement-session');
    },
  );

  it('preserves the previous session when cancellation has no confirmed session and rejects a lost lease', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    await h.enqueue(agentId);
    const [first] = await claim(h, runner);
    await post(runner, first.run.id, 'start', start);
    await post(runner, first.run.id, 'complete', {
      summary: 'done',
      handledInputIds: first.inputs.map((i: { id: string }) => i.id),
      sessionId: 'old-session',
    });
    await h.enqueue(agentId);
    const [second] = await claim(h, runner);
    await post(runner, second.run.id, 'start', start);
    await h.services.runs.cancel(second.run.id, 'owner');
    expect((await post(runner, second.run.id, 'cancelAck')).status).toBe(200);
    await h.enqueue(agentId);
    const [third] = await claim(h, runner);
    expect(third.prompt.resumeSessionId).toBe('old-session');
    await post(runner, third.run.id, 'start', start);
    h.clock.advance(46_000);
    await h.sweep();
    const lost = await post(runner, third.run.id, 'cancelAck', {
      sessionId: 'unconfirmed',
    });
    expect(lost.body.error.reason).toBe('LEASE_LOST');
    expect(
      (
        await h.database
          .connection()
          .repository<{ sessionId: string }>('agSessions')
          .findOne({ filter: { agentId } })
      )?.sessionId,
    ).toBe('old-session');
  });

  it('runs from start to completion, recording events once', async () => {
    h = await createHarness();
    const { runner, runId, inputIds } = await claimed();
    const started = await post(runner, runId, 'start', start);
    expect(started.body.data).toMatchObject({
      status: 'running',
      cancelRequested: false,
    });

    const events = [
      { seq: 1, at: '2026-10-01T00:00:01.000Z', type: 'text', content: 'Hi' },
      {
        seq: 2,
        at: '2026-10-01T00:00:02.000Z',
        type: 'toolUse',
        tool: 'Bash',
        input: { command: 'ls' },
      },
    ];
    expect((await post(runner, runId, 'events', { events })).body.data).toEqual(
      {
        accepted: 2,
        duplicates: 0,
        cancelRequested: false,
      },
    );
    // A resent batch is stored once.
    expect(
      (
        await post(runner, runId, 'events', {
          events: [
            ...events,
            { seq: 3, at: 'x', type: 'text', content: 'Bye' },
          ],
        })
      ).body.data,
    ).toMatchObject({ accepted: 1, duplicates: 2 });
    const page = await h.services.runs.events(runId, 0, 100);
    expect(page.events.map((event) => event.seq)).toEqual([1, 2, 3]);
    expect(page.events[1]).toMatchObject({
      tool: 'Bash',
      input: { command: 'ls' },
    });

    const done = await post(runner, runId, 'complete', {
      summary: 'Fixed.',
      handledInputIds: inputIds,
      usage: [
        { tool: 'claude', model: 'opus', inputTokens: 10, outputTokens: 5 },
      ],
      sessionId: 'session-1',
      repos: [
        {
          url: 'git@x:a/b.git',
          branch: 'agent/SMP-1',
          pushed: true,
          headSha: 'abc',
        },
      ],
    });
    expect(done.status).toBe(200);
    expect(done.body.data).toEqual({ status: 'completed' });
    const detail = await h.services.runs.detail(runId);
    expect(detail).toMatchObject({
      status: 'completed',
      summary: 'Fixed.',
      repos: [{ branch: 'agent/SMP-1', pushed: true }],
      usage: [{ tool: 'claude', inputTokens: 10, outputTokens: 5 }],
    });
    expect(detail.inputs.every((input) => input.handledAt)).toBe(true);
    expect(h.finished.map((run) => run.status)).toEqual(['completed']);

    // Reports after the end are refused.
    const late = await post(runner, runId, 'events', {
      events: [{ seq: 4, at: 'x', type: 'text' }],
    });
    expect(late.status).toBe(400);
    expect(late.body.error.reason).toBe('RUN_NOT_ACTIVE');
  });

  it('stores 24 new events in a single bulk SQL insert and skips replayed sequences', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    expect((await post(runner, runId, 'start', start)).status).toBe(200);
    const at = h.clock.now().toISOString();
    const events = textEvents(25, at);
    const [stored, ...fresh] = events;
    expect(
      (await post(runner, runId, 'events', { events: [stored] })).status,
    ).toBe(200);

    const conn = h.database.connection();
    const client = await conn.client<Knex>();
    const queries: { sql: string; bindings: unknown[] }[] = [];
    const listen = (query: (typeof queries)[number]) => queries.push(query);
    const emitted = vi.fn();
    const stop = h.services.events.on('run.events', emitted);
    client.on('query', listen);
    try {
      const response = await post(runner, runId, 'events', {
        events: [stored, ...fresh, { ...fresh[0], content: 'Duplicate' }],
      });
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual({
        accepted: 24,
        duplicates: 2,
        cancelRequested: false,
      });
    } finally {
      client.off('query', listen);
      stop();
    }

    const inserts = queries.filter(isEventInsert);
    // The Oracle Repository intentionally falls back to single-row writes for timestamp columns.
    expect(inserts).toHaveLength(conn.dialect === 'oracle' ? 24 : 1);
    const lookups = queries.filter(({ sql }) =>
      /^select\s.*ag_run_events/is.test(sql),
    );
    expect(lookups).toHaveLength(1);
    expect(lookups[0].sql).toMatch(/\bin\s*\(/i);
    expect(lookups[0].bindings).toHaveLength(26);
    expect(emitted).toHaveBeenCalledExactlyOnceWith({
      type: 'run.events',
      runId,
      lastSeq: 25,
    });
    const rows = await eventsRepo(conn).findMany({
      filter: { runId },
      sort: (sort) => sort.field('seq').asc(),
    });
    expect(rows).toEqual(
      events.map((event) => ({
        ...event,
        id: expect.any(String),
        runId,
        tool: null,
        input: null,
        output: null,
        meta: null,
        truncated: false,
        createdAt: at,
      })),
    );
  });

  it('rolls back earlier batches if a later SQL insert fails and accepts a retry', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    expect((await post(runner, runId, 'start', start)).status).toBe(200);
    const before = await h.services.runs.get(runId);
    h.clock.advance(1000);
    const at = h.clock.now().toISOString();
    const request = { events: textEvents(257, at) };
    const conn = h.database.connection();
    const rows = eventsRepo(conn);
    const client = await conn.client<Knex>();
    const inserts: { sql: string; bindings: unknown[]; __knexTxId?: string }[] =
      [];
    const listen = (query: (typeof inserts)[number]) => {
      if (isEventInsert(query)) inserts.push(query);
    };
    let id = 0;
    const reports = createRunnerReports({
      tx: h.services.tx,
      // Make the second batch attempt to reuse the first row's primary key.
      ids: { next: () => `batch-${++id === 81 ? 1 : id}` },
      clock: h.clock,
      subjects: h.services.subjects,
      cliName: 'acme',
      appName: 'Acme',
    });
    const holder = { id: runner.runnerId };
    const emitted = vi.fn();
    const stop = h.services.events.on('run.events', emitted);
    client.on('query', listen);
    try {
      await expect(reports.events(holder, runId, request)).rejects.toThrow();
      expect(inserts).toHaveLength(conn.dialect === 'oracle' ? 81 : 2);
      expect(await rows.count({ filter: { runId } })).toBe(0);
      expect((await h.services.runs.get(runId)).lastActivityAt).toBe(
        before.lastActivityAt,
      );
      expect(emitted).not.toHaveBeenCalled();

      inserts.length = 0;
      await expect(reports.events(holder, runId, request)).resolves.toEqual({
        accepted: 257,
        duplicates: 0,
        cancelRequested: false,
      });
      if (conn.dialect === 'oracle') expect(inserts).toHaveLength(257);
      else
        expect(inserts.map(({ bindings }) => bindings.length)).toEqual([
          960, 960, 960, 204,
        ]);
      expect(inserts[0].__knexTxId).toBeTruthy();
      expect(new Set(inserts.map((query) => query.__knexTxId)).size).toBe(1);
      expect(await rows.count({ filter: { runId } })).toBe(257);
      expect((await h.services.runs.get(runId)).lastActivityAt).toBe(at);
      expect(emitted).toHaveBeenCalledExactlyOnceWith({
        type: 'run.events',
        runId,
        lastSeq: 257,
      });
    } finally {
      client.off('query', listen);
      stop();
    }
  });

  it('strips NUL characters and redacts secrets before cutting event text to the byte limit', async () => {
    h = await createHarness();
    const { runner, runId, inputIds, token } = await claimed();
    await post(runner, runId, 'start', start);
    const padding = '界'.repeat(22_000);
    const reported = await post(runner, runId, 'events', {
      events: [
        {
          seq: 1,
          at: '2026-10-01T00:00:01.000Z',
          type: 'text',
          content: `a\0b ${token} ${padding}`,
        },
        {
          seq: 2,
          at: '2026-10-01T00:00:02.000Z',
          type: 'toolResult',
          tool: 'Ba\0sh',
          input: { 'com\0mand': ['c\0at', { nested: `x\0y ${token}` }] },
          output: `bin\0ary ${token} ${padding}`,
          meta: { note: `m\0eta ${token}` },
        },
      ],
    });
    expect(reported.body.data).toMatchObject({ accepted: 2 });
    const page = await h.services.runs.events(runId, 0, 100);
    const cutAfter = (text: string) => {
      const prefix = `${text} ${REDACTED} `;
      return (
        prefix +
        '界'.repeat(Math.floor((65_535 - Buffer.byteLength(prefix)) / 3))
      );
    };
    expect(page.events[0]).toMatchObject({
      content: cutAfter('ab'),
      truncated: true,
    });
    expect(page.events[1]).toMatchObject({
      tool: 'Bash',
      input: { command: ['cat', { nested: `xy ${REDACTED}` }] },
      output: cutAfter('binary'),
      meta: { note: `meta ${REDACTED}` },
      truncated: true,
    });
    expect(JSON.stringify(page.events)).not.toContain('\\u0000');

    const done = await post(runner, runId, 'complete', {
      summary: 'Fix\0ed.',
      handledInputIds: inputIds,
    });
    expect(done.status).toBe(200);
    expect(await h.services.runs.detail(runId)).toMatchObject({
      summary: 'Fixed.',
    });
  });

  it('delivers input added while a run is dispatched or running, and fences completion on it', async () => {
    h = await createHarness();
    const { runner, runId, inputIds } = await claimed();
    const whileDispatched = await h.services.runs.addInput(runId, {
      type: 'comment',
      actor: { kind: 'user', id: 'bob', name: 'Bob' },
      text: 'Also update the docs.',
    });
    const lease = await post(runner, runId, 'lease');
    expect(
      lease.body.data.inputs.map((input: { id: string }) => input.id),
    ).toEqual([...inputIds, whileDispatched]);

    await post(runner, runId, 'start', start);
    const whileRunning = await h.services.runs.enqueue({
      agentId: (await h.services.runs.get(runId)).agentId,
      subject: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'bob', name: 'Bob' },
        text: 'And the changelog.',
      },
    });
    expect(whileRunning).toMatchObject({ runId, outcome: 'appended' });
    const status = await h.request(
      'GET',
      `/agents/runners/runs/${runId}/status`,
      {
        runnerKey: runner.key,
      },
    );
    expect(
      status.body.data.inputs.map((input: { text: string }) => input.text),
    ).toEqual(['Please do it.', 'Also update the docs.', 'And the changelog.']);

    const early = await post(runner, runId, 'complete', {
      summary: 'Done.',
      handledInputIds: [...inputIds, whileDispatched],
    });
    expect(early.status).toBe(400);
    expect(early.body.error).toMatchObject({
      reason: 'RUN_INPUT_PENDING',
      metadata: { inputIds: [whileRunning.inputId] },
    });
    expect((await h.services.runs.get(runId)).status).toBe('running');

    const complete = await post(runner, runId, 'complete', {
      summary: 'Done.',
      handledInputIds: [...inputIds, whileDispatched, whileRunning.inputId],
    });
    expect(complete.body.data.status).toBe('completed');
  });

  it('asks the runner to stop a cancelled run and records the acknowledgement', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    await post(runner, runId, 'start', start);
    const cancelled = await h.services.runs.cancel(runId, 'owner');
    expect(cancelled.cancelRequestedAt).not.toBeNull();
    expect(cancelled.status).toBe('running');

    const status = await h.request(
      'GET',
      `/agents/runners/runs/${runId}/status`,
      {
        runnerKey: runner.key,
      },
    );
    expect(status.body.data.cancelRequested).toBe(true);
    const beat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: {
        version: '1',
        features: ['input'],
        tools: [{ kind: 'claude', authenticated: true }],
        active: [{ runId }, { runId: 'gone' }],
        load: { slots: 2, free: 1 },
      },
    });
    expect(beat.body.data).toMatchObject({
      cancelRequested: [runId],
      release: ['gone'],
    });

    const ack = await post(runner, runId, 'cancelAck', {});
    expect(ack.body.data).toEqual({ status: 'cancelled' });
    expect(h.finished.map((run) => run.status)).toEqual(['cancelled']);
  });

  it('cancels a queued run at once, and records an unacknowledged cancellation after the grace period', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const queued = await h.enqueue(agentId, '9');
    expect((await h.services.runs.cancel(queued, 'owner')).status).toBe(
      'cancelled',
    );

    const { runId } = await claimed();
    await h.services.runs.cancel(runId, 'owner');
    h.clock.advance(61_000);
    // The runner stays in touch, but never acknowledges.
    await h.sweep();
    expect((await h.services.runs.get(runId)).status).toBe('cancelled');
  });

  it('retries a retryable failure after a back-off, then fails when attempts run out', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 2 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    await post(runner, runId, 'start', start);
    await post(runner, runId, 'events', {
      events: [{ seq: 1, at: 'x', type: 'text' }],
    });
    const failed = await post(runner, runId, 'fail', {
      reason: 'toolRateLimit',
      detail: 'Slow down.',
    });
    expect(failed.body.data).toEqual({
      status: 'queued',
      retryAt: '2026-10-01T00:00:30.000Z',
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      attempt: 2,
      runnerId: null,
      failureReason: 'toolRateLimit',
      failureDetail: 'Slow down.',
    });
    // Not before the back-off.
    expect(await claim(h, runner)).toEqual([]);
    h.clock.advance(30_000);
    const [again] = await claim(h, runner);
    expect(again.run).toMatchObject({ id: runId, attempt: 2, firstSeq: 2 });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'dispatched',
      failureReason: null,
      failureDetail: null,
    });

    await post(runner, runId, 'start', start);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'running',
      failureReason: null,
      failureDetail: null,
    });
    await h.database
      .connection()
      .repository('agRuns')
      .updateMany({
        filter: { id: runId },
        values: { failureReason: 'toolRateLimit', failureDetail: 'Old detail' },
      });
    const final = await post(runner, runId, 'fail', { reason: 'toolNetwork' });
    expect(final.body.data).toEqual({ status: 'failed' });
    expect(await h.services.runs.get(runId)).toMatchObject({
      failureReason: 'toolNetwork',
      failureDetail: null,
    });
    expect(h.finished.map((run) => [run.status, run.failureReason])).toEqual([
      ['failed', 'toolNetwork'],
    ]);
  });

  it('clears retry failures on recovery and success, preserving historical errors', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 2 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    const [first] = await claim(h, runner);
    await post(runner, runId, 'start', start);
    await post(runner, runId, 'events', {
      events: [
        {
          seq: 1,
          at: h.clock.now().toISOString(),
          type: 'error',
          content: 'First connection failure',
        },
      ],
    });
    await post(runner, runId, 'fail', {
      reason: 'toolNetwork',
      detail: 'First connection failure',
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      failureReason: 'toolNetwork',
      failureDetail: 'First connection failure',
    });
    h.clock.advance(30_000);
    await claim(h, runner);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'dispatched',
      failureReason: null,
      failureDetail: null,
    });
    await post(runner, runId, 'start', start);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'running',
      failureReason: null,
      failureDetail: null,
    });
    // An already-running legacy record must also be cleared on completion.
    await h.database
      .connection()
      .repository('agRuns')
      .updateMany({
        filter: { id: runId },
        values: {
          failureReason: 'toolNetwork',
          failureDetail: 'Legacy failure',
        },
      });
    expect(
      (
        await post(runner, runId, 'complete', {
          summary: 'Recovered successfully',
          handledInputIds: first.inputs.map(
            (input: { id: string }) => input.id,
          ),
        })
      ).status,
    ).toBe(200);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'completed',
      failureReason: null,
      failureDetail: null,
      executions: [
        expect.objectContaining({ attempt: 1, failureReason: 'toolNetwork' }),
        expect.objectContaining({ attempt: 2 }),
      ],
    });
    expect((await h.services.runs.events(runId, 0, 100)).events).toContainEqual(
      expect.objectContaining({
        type: 'error',
        content: 'First connection failure',
      }),
    );
  });

  it('uses the latest failure details and clears them when a queued retry is cancelled', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 3 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    await post(runner, runId, 'start', start);
    await post(runner, runId, 'fail', {
      reason: 'toolNetwork',
      detail: 'First failure',
    });
    h.clock.advance(30_000);
    await claim(h, runner);
    await post(runner, runId, 'start', start);
    await post(runner, runId, 'fail', {
      reason: 'toolRateLimit',
      detail: 'Latest failure',
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      failureReason: 'toolRateLimit',
      failureDetail: 'Latest failure',
    });
    await h.services.runs.cancel(runId, 'owner');
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'cancelled',
      failureReason: 'cancelled',
      failureDetail: null,
    });
  });

  it('ends disk-full failures with the machine name without automatic retry or an extra attempt', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    await post(runner, runId, 'start', start);
    const failed = await post(runner, runId, 'fail', {
      reason: 'runnerDiskFull',
      detail: 'ENOSPC: write',
    });
    expect(failed.body.data).toEqual({ status: 'failed' });
    const storedRunner = await h.services.runners.get(runner.runnerId);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'failed',
      failureReason: 'runnerDiskFull',
      attempt: 1,
      failureDetail: `Runner ${storedRunner.name} is out of disk space: ENOSPC: write`,
    });
    expect(h.finished).toHaveLength(1);
    expect(await claim(h, runner)).toEqual([]);
  });

  it('queues a run again when preparing it failed on the network, but not when the checkout failed', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 3 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    const [first] = await claim(h, runner);
    expect(first.run.acceptedFailures).toContain('prepareNetwork');
    const failed = await post(runner, runId, 'fail', {
      reason: 'prepareNetwork',
      detail: 'git fetch failed on the network after 3 retries on this runner',
    });
    expect(failed.body.data).toMatchObject({ status: 'queued' });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      attempt: 2,
      runnerId: null,
    });
    h.clock.advance(60_000);
    const [again] = await claim(h, runner);
    expect(again.run).toMatchObject({ id: runId, attempt: 2 });
    const final = await post(runner, runId, 'fail', {
      reason: 'checkoutFailed',
    });
    expect(final.body.data).toEqual({ status: 'failed' });
    expect(h.finished.map((run) => [run.status, run.failureReason])).toEqual([
      ['failed', 'checkoutFailed'],
    ]);
  });

  it('requeues upgrades immediately without consuming attempts or notifying the subject, retaining task inputs', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 1 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    const [first] = await claim(h, runner);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const current = attempt === 1 ? first : (await claim(h, runner))[0];
      expect(current.run).toMatchObject({ id: runId, attempt });
      expect(current.inputs).toEqual(first.inputs);
      if (attempt > 1)
        expect(current.prompt.turn).toContain(
          'interrupted by a runner upgrade',
        );
      await post(runner, runId, 'start', start);
      expect(
        (
          await post(runner, runId, 'fail', {
            reason: 'runnerUpgrade',
            handledInputIds: current.inputs.map((input) => input.id),
            sessionId: 'upgrade-session',
          })
        ).body.data,
      ).toMatchObject({ status: 'queued' });
      expect(h.finished).toEqual([]);
    }
    const [again] = await claim(h, runner);
    expect(again.run.attempt).toBe(4);
    expect(again.prompt.resumeSessionId).toBe('upgrade-session');
    expect(
      (await post(runner, runId, 'fail', { reason: 'toolNetwork' })).body.data,
    ).toEqual({ status: 'failed' });
    expect(h.finished).toHaveLength(1);
  });

  it('requeues workspace cleanup and cache-lock timeouts reported as workspaceBusy', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 3 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    const [first] = await claim(h, runner);
    expect(first.run.acceptedFailures).toContain('workspaceBusy');
    expect(
      (
        await post(runner, runId, 'fail', {
          reason: 'workspaceBusy',
          detail:
            'The runner timed out waiting for workspace cleanup or cache preparation.',
        })
      ).body.data,
    ).toMatchObject({ status: 'queued' });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      runnerId: null,
      attempt: 2,
    });
    expect(await claim(h, runner)).toEqual([]);
    h.clock.advance(30_000);
    const [again] = await claim(h, runner);
    expect(again.run.id).toBe(runId);
  });

  it('waits for a held workspace without using up the attempts, then runs', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 1 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    for (let wait = 1; wait <= 4; wait += 1) {
      const [claimedRun] = await claim(h, runner);
      expect(claimedRun.run.id).toBe(runId);
      expect(
        (
          await post(runner, runId, 'fail', {
            reason: 'workspaceBusy',
            detail: 'Another live process holds this workspace.',
          })
        ).body.data,
      ).toMatchObject({ status: 'queued' });
      h.clock.advance(2 * 60_000);
    }
    const [running] = await claim(h, runner);
    expect(running.run.id).toBe(runId);
    await post(runner, runId, 'start', start);
    const done = await post(runner, runId, 'complete', {
      summary: 'Done.',
      handledInputIds: running.inputs.map((input: { id: string }) => input.id),
    });
    expect(done.status).toBe(200);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'completed',
    });
  });

  it('still counts real failures after workspace waits', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 1 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    await post(runner, runId, 'fail', { reason: 'workspaceBusy' });
    h.clock.advance(60_000);
    await claim(h, runner);
    const failed = await post(runner, runId, 'fail', { reason: 'toolNetwork' });
    expect(failed.body.data).toEqual({ status: 'failed' });
  });

  it('fails a run whose workspace stays held past the wait limit', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 3 });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    let status: unknown = 'queued';
    let tries = 0;
    while (status === 'queued') {
      tries += 1;
      const [claimedRun] = await claim(h, runner);
      expect(claimedRun.run.id).toBe(runId);
      status = (
        (await post(runner, runId, 'fail', { reason: 'workspaceBusy' })).body
          .data as { status: string }
      ).status;
      h.clock.advance(30 * 60_000);
    }
    expect(status).toBe('failed');
    expect(tries).toBeGreaterThan(3);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'failed',
      failureReason: 'workspaceBusy',
    });
  });

  it('fails a non-retryable failure at once', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    const failed = await post(runner, runId, 'fail', { reason: 'toolAuth' });
    expect(failed.body.data).toEqual({ status: 'failed' });
  });

  it('takes back a run whose lease lapsed, and the old runner learns it lost the run', async () => {
    h = await createHarness();
    const { runner, runId } = await claimed();
    await post(runner, runId, 'start', start);
    h.clock.advance(30_000);
    expect((await post(runner, runId, 'lease')).status).toBe(200);
    h.clock.advance(46_000);
    // The runner keeps its heartbeat but stopped renewing the lease.
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: {
        version: '1',
        features: ['input'],
        tools: [{ kind: 'claude', authenticated: true }],
        active: [],
        load: { slots: 2, free: 2 },
      },
    });
    const report = await h.sweep();
    expect(report.requeued).toBe(1);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      attempt: 2,
      failureReason: 'leaseExpired',
    });
    const lost = await post(runner, runId, 'events', {
      events: [{ seq: 9, at: 'x', type: 'text' }],
    });
    expect(lost.status).toBe(409);
    expect(lost.body.error.reason).toBe('LEASE_LOST');
  });

  it('recovers the runs of a runner killed outright', async () => {
    h = await createHarness();
    const { runner, runId, token } = await claimed();
    await post(runner, runId, 'start', start);
    expect(
      (await h.request('GET', '/agents/runs/current', { runToken: token }))
        .status,
    ).toBe(200);

    // kill -9: no heartbeat, no lease, no report for 150 seconds.
    h.clock.advance(151_000);
    const survivor = await h.registerRunner({ name: 'survivor' });
    const report = await h.sweep();
    expect(report).toMatchObject({ runnersOffline: 1, requeued: 1 });
    expect(
      (await h.request('GET', '/agents/runs/current', { runToken: token }))
        .status,
    ).toBe(401);

    const [taken] = await claim(h, survivor);
    expect(taken.run).toMatchObject({ id: runId, attempt: 2 });

    // The restarted runner reports its orphan and is told to let it go.
    const beat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: {
        version: '1',
        features: ['input'],
        tools: [{ kind: 'claude', authenticated: true }],
        active: [{ runId }],
        load: { slots: 2, free: 1 },
      },
    });
    expect(beat.body.data.release).toEqual([runId]);
    const orphan = await post(runner, runId, 'fail', {
      reason: 'leaseExpired',
    });
    expect(orphan.body.error.reason).toBe('LEASE_LOST');
  });

  it('serves the run to its token while the run is held, and the context again', async () => {
    h = await createHarness();
    const { runner, runId, token, inputIds } = await claimed();
    const self = await h.request('GET', '/agents/runs/current', {
      runToken: token,
    });
    expect(self.body.data).toMatchObject({
      runId,
      status: 'dispatched',
      subjectRef: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      cancelRequested: false,
      freshSession: false,
    });
    expect(
      self.body.data.inputs.map((input: { id: string }) => input.id),
    ).toEqual(inputIds);
    expect(
      (
        await h.request('GET', '/agents/runs/current/context', {
          runToken: token,
        })
      ).body.data,
    ).toEqual({ sampleId: '1' });
    expect(
      (await h.request('GET', '/agents/runs/current', { runToken: 'fgr_bad' }))
        .status,
    ).toBe(401);

    await post(runner, runId, 'start', start);
    await post(runner, runId, 'complete', {
      summary: '',
      handledInputIds: inputIds,
    });
    const after = await h.request('GET', '/agents/runs/current', {
      runToken: token,
    });
    expect(after.status).toBe(401);
    expect(after.body.error.reason).toBe('RUN_TOKEN_INVALID');
  });

  it('reports an independent session to the held run token', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    await h.services.runs.enqueue({
      agentId,
      subject: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      freshSession: true,
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'Please review.',
      },
    });
    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    const self = await h.request('GET', '/agents/runs/current', {
      runToken: payload.cli.credential.content.token,
    });
    expect(self.status).toBe(200);
    expect(self.body.data.freshSession).toBe(true);
  });

  it('refuses a runner that never held the run', async () => {
    h = await createHarness();
    const { runId } = await claimed();
    const stranger = await h.registerRunner({ name: 'stranger' });
    const response = await post(stranger, runId, 'lease');
    expect(response.status).toBe(403);
    expect(response.body.error.reason).toBe('RUN_NOT_OWNED');
  });

  it('fails a run that reports nothing for twice its idle timeout', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({
      toolPolicy: { idleTimeoutMs: 60_000 },
    });
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    await post(runner, runId, 'start', start);
    for (let i = 0; i < 5; i += 1) {
      h.clock.advance(30_000);
      await post(runner, runId, 'lease');
    }
    await h.sweep();
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'failed',
      failureReason: 'idleTimeout',
    });
  });

  const work = (
    agentId: string,
    subjectId: string,
    extra: { priority?: number; fireAt?: string; kind?: string } = {},
  ) =>
    h.services.runs.enqueue({
      agentId,
      subject: { kind: extra.kind ?? 'sample', id: subjectId },
      actorUserId: 'owner',
      ...(extra.priority === undefined ? {} : { priority: extra.priority }),
      ...(extra.fireAt === undefined ? {} : { fireAt: extra.fireAt }),
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'Please do it.',
      },
    });

  it('claims the most urgent run first, and raises a waiting run to the work merged into it', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxConcurrentRuns: 5 });
    const low = await work(agentId, '1', { priority: 0 });
    const urgent = await work(agentId, '2', { priority: -4 });
    const raised = await work(agentId, '3', { priority: 0 });
    expect((await work(agentId, '3', { priority: -5 })).outcome).toBe('merged');
    expect((await h.services.runs.get(raised.runId)).priority).toBe(-5);
    // Merging less urgent work leaves it.
    await work(agentId, '3', { priority: 2 });
    expect((await h.services.runs.get(raised.runId)).priority).toBe(-5);

    const runner = await h.registerRunner({ slots: 5 });
    const claimed = [];
    for (let i = 0; i < 3; i += 1)
      claimed.push(...(await claim(h, runner)).map((p) => p.run.id));
    expect(claimed).toEqual([raised.runId, urgent.runId, low.runId]);
  });

  it('holds a delayed run until its moment, unless work for now is merged into it', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxConcurrentRuns: 5 });
    const delayed = await work(agentId, '1', {
      fireAt: '2026-10-01T00:10:00.000Z',
    });
    const merged = await work(agentId, '2', {
      fireAt: '2026-10-01T00:10:00.000Z',
    });
    await work(agentId, '2');
    // A moment already past is now.
    const past = await work(agentId, '3', {
      fireAt: '2026-09-30T00:00:00.000Z',
    });
    expect(await h.services.runs.get(past.runId)).toMatchObject({
      availableAt: null,
    });

    const runner = await h.registerRunner({ slots: 5 });
    const first = (await claimRepeatedly(h, runner, 5))
      .map((p) => p.run.id)
      .sort();
    expect(first).toEqual([merged.runId, past.runId].sort());
    h.clock.advance(10 * 60_000);
    expect((await claimRepeatedly(h, runner, 5)).map((p) => p.run.id)).toEqual([
      delayed.runId,
    ]);
    await expect(
      work(agentId, '4', { fireAt: 'not a date' }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });

  it('keeps why queued work was withdrawn', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const queued = await work(agentId, '1');
    const [ended] = await h.services.runs.withdrawQueued({
      subject: { kind: 'sample', id: '1' },
      byUserId: null,
      detail: 'The sample waits for another.',
    });
    expect(ended).toMatchObject({
      id: queued.runId,
      status: 'cancelled',
      failureReason: 'cancelled',
      failureDetail: 'The sample waits for another.',
    });
  });

  it('fails a queued run that waited longer than its subject allows', async () => {
    h = await createHarness();
    h.services.subjects.register({
      kind: 'expiring',
      queuedExpiryMs: 60 * 60_000,
      context: {
        assemble: () => Promise.reject(new Error('Not claimed here.')),
      },
    });
    const agentId = await h.createAgent({ maxConcurrentRuns: 5 });
    const stale = await work(agentId, '1', { kind: 'expiring' });
    const delayed = await work(agentId, '2', {
      kind: 'expiring',
      fireAt: '2026-10-01T00:50:00.000Z',
    });
    // Subjects without an expiry wait however long it takes.
    const patient = await work(agentId, '3');
    h.clock.advance(61 * 60_000);
    await h.sweep();
    expect(await h.services.runs.get(stale.runId)).toMatchObject({
      status: 'failed',
      failureReason: 'queuedExpired',
    });
    // Counted from when the delayed run became claimable.
    expect((await h.services.runs.get(delayed.runId)).status).toBe('queued');
    expect((await h.services.runs.get(patient.runId)).status).toBe('queued');
    h.clock.advance(50 * 60_000);
    await h.sweep();
    expect((await h.services.runs.get(delayed.runId)).status).toBe('failed');
  });

  it('cancels the queued runs of an archived agent', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    await h.disableAgent(agentId);
    await h.sweep();
    expect((await h.services.runs.get(runId)).status).toBe('cancelled');
  });
});
