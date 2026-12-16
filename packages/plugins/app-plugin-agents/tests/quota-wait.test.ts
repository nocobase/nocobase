import { quotaBlocks } from '../shared/runners.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { claim, createHarness, type Harness } from './harness.js';

let h: Harness;
afterEach(async () => {
  await h?.close();
});

describe('preserved quota work', () => {
  async function setup(
    tool: 'claude' | 'antigravity' | 'gemini' = 'claude',
    model: string | null = null,
  ) {
    h = await createHarness();
    const binding = h.services.subjects.get('sample')!;
    const onQuotaWait = vi.fn(async () => {});
    h.services.subjects.register({
      ...binding,
      kind: 'quota',
      quotaWait: true,
      sink: { ...binding.sink, onQuotaWait },
      queuedExpiryMs: 1,
    });
    const agentId = await h.createAgent({
      maxAttempts: 1,
      modelEntries: [{ tool, model }],
    });
    const runner = await h.registerRunner({
      enabledTools: [tool],
      tools: [
        {
          kind: tool,
          authenticated: true,
          models: model ? [{ id: model }] : [],
        },
      ],
      features: [
        'strictSession',
        'input',
        'checkout',
        'directories',
        'skills',
        'secrets',
      ],
    });
    const queued = await h.services.runs.enqueue({
      agentId,
      subject: { kind: 'quota', id: '1' },
      actorUserId: 'owner',
      input: {
        type: 'signal',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'Continue the step',
      },
    });
    const [payload] = await claim(h, runner);
    expect(payload.run.id).toBe(queued.runId);
    await h.runners.reports.start(
      await h.services.runners.get(runner.runnerId),
      payload.run.id,
      {
        workDir: '/work/original',
        adapter: { kind: tool },
        acceptsInput: true,
      },
    );
    return { runner, runId: payload.run.id, onQuotaWait };
  }

  it.each(['antigravity', 'gemini'] as const)(
    'persists %s quota events and pins the interrupted work for handoff',
    async (tool) => {
      const { runner, runId, onQuotaWait } = await setup(tool, 'gemini-4-neon');
      const machine = await h.services.runners.get(runner.runnerId);
      const now = h.clock.now().getTime();
      const resetsAt =
        tool === 'antigravity' ? new Date(now + 60000).toISOString() : null;
      const window =
        tool === 'antigravity'
          ? {
              scope: 'provider' as const,
              target: 'gemini',
              window: 'five_hour',
              usedPercent: 100,
              exhausted: true,
              resetsAt,
            }
          : {
              scope: 'tool' as const,
              target: '',
              window: 'account',
              exhausted: true,
              resetsAt,
            };
      const windows =
        tool === 'antigravity'
          ? [
              window,
              { ...window, target: '3p' },
              { ...window, scope: 'tool' as const, target: '' },
            ]
          : [window];
      await h.runners.reports.events(machine, runId, {
        events: [
          {
            seq: 1,
            type: 'status',
            content: 'quota',
            at: h.clock.now().toISOString(),
            meta: { quota: { windows } },
          },
        ],
      });
      const updated = await h.services.runners.get(runner.runnerId);
      expect(updated.quotaUsage).toMatchObject([{ tool, ...window }]);
      expect(updated.unavailableModels).toMatchObject([
        { tool, reason: 'toolQuota', model: window.target, resetsAt },
      ]);
      await h.runners.reports.fail(machine, runId, {
        reason: 'toolQuota',
        sessionId: 'kept',
        quota: { windows: [window] },
      });
      expect(await h.services.runs.get(runId)).toMatchObject({
        runnerPinId: runner.runnerId,
        id: runId,
        status: resetsAt ? 'queued' : 'failed',
        failureReason: 'toolQuota',
        availableAt: resetsAt,
      });
      expect(onQuotaWait).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          id: runId,
          failureReason: 'toolQuota',
          runnerPinId: runner.runnerId,
          availableAt: resetsAt,
        }),
      );
      expect(
        (await h.services.runners.get(runner.runnerId)).quotaRevision,
      ).toBe(updated.quotaRevision);
      if (tool === 'antigravity') {
        expect(
          quotaBlocks(updated, { tool, model: 'gemini-4-carbon' }, now),
        ).toHaveLength(1);
        expect(
          quotaBlocks(updated, { tool, model: 'claude-sonnet-5-5' }, now),
        ).toEqual([]);
        h.clock.advance(61000);
        expect((await claim(h, runner))[0]?.run.id).toBe(runId);
      }
    },
  );

  it('requeues the same run without consuming its budget and resumes only on the original capable Runner', async () => {
    const { runner, runId } = await setup();
    const machine = await h.services.runners.get(runner.runnerId);
    const reset = new Date(h.clock.now().getTime() + 60_000).toISOString();
    await h.runners.reports.fail(machine, runId, {
      reason: 'toolQuota',
      sessionId: 'original-session',
      quota: {
        windows: [
          {
            scope: 'tool',
            target: 'claude',
            window: 'test',
            exhausted: true,
            resetsAt: reset,
          },
        ],
      },
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      runnerPinId: runner.runnerId,
      sessionId: 'original-session',
      availableAt: reset,
    });
    const { query } = h.database.connection();
    await expect(
      query
        .selectFrom('agRuns')
        .select('durationMs')
        .where('id', '=', runId)
        .executeTakeFirst(),
    ).resolves.toEqual({ durationMs: null });
    expect(await claim(h, runner)).toEqual([]);
    const other = await h.registerRunner({
      features: ['strictSession', 'input'],
    });
    h.clock.advance(61_000);
    expect(await claim(h, other)).toEqual([]);
    // Expiry cannot destroy a quota wait, including an offline Runner.
    await h.sweep();
    expect((await h.services.runs.get(runId)).status).toBe('queued');
    const [resumed] = await claim(h, runner);
    expect(resumed).toMatchObject({
      run: { id: runId },
      session: { strict: true },
      prompt: { session: 'resume', resumeSessionId: 'original-session' },
    });
  });

  it('keeps unknown resets and unavailable sessions pinned for explicit retry', async () => {
    const { runner, runId } = await setup();
    const machine = await h.services.runners.get(runner.runnerId);
    await h.runners.reports.fail(machine, runId, {
      reason: 'toolQuota',
      sessionId: 'kept',
    });
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'failed',
      runnerPinId: runner.runnerId,
    });
    h.clock.advance(100_000_000);
    expect(await claim(h, runner)).toEqual([]);
    const retry = await h.services.runs.retry(runId, 'owner');
    expect(retry).toMatchObject({
      runnerPinId: runner.runnerId,
      sessionId: 'kept',
      tool: 'claude',
    });
  });

  it('records a replacement once, so the original cannot also be retried or replaced again', async () => {
    const { runner, runId } = await setup();
    const machine = await h.services.runners.get(runner.runnerId);
    await h.runners.reports.fail(machine, runId, {
      reason: 'toolQuota',
      sessionId: 'kept',
    });
    const other = await h.createAgent({ maxAttempts: 1 });
    const replace = () =>
      h.services.runs.enqueue({
        agentId: other,
        subject: { kind: 'quota', id: '1' },
        actorUserId: 'owner',
        runnerId: runner.runnerId,
        freshSession: true,
        replacesRunId: runId,
        input: {
          type: 'signal',
          actor: { kind: 'user', id: 'owner', name: 'Owner' },
          text: 'Take over the step',
        },
      });
    const next = await replace();
    expect(next.outcome).toBe('created');
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'cancelled',
      cancelledById: 'owner',
    });
    expect(await h.services.runs.retryInfo(runId)).toMatchObject({
      runId: next.runId,
    });
    await expect(h.services.runs.retry(runId, 'owner')).rejects.toMatchObject({
      code: 'RUN_ALREADY_RETRIED',
    });
    await expect(replace()).rejects.toMatchObject({
      code: 'RUN_ALREADY_RETRIED',
    });
  });

  it('refuses a replacement after the original was retried, and cancels a queued original it replaces', async () => {
    const { runner, runId } = await setup();
    const machine = await h.services.runners.get(runner.runnerId);
    await h.runners.reports.fail(machine, runId, { reason: 'toolQuota' });
    const retry = await h.services.runs.retry(runId, 'owner');
    const other = await h.createAgent({ maxAttempts: 1 });
    const replace = (target: string) =>
      h.services.runs.enqueue({
        agentId: other,
        subject: { kind: 'quota', id: '1' },
        actorUserId: 'owner',
        runnerId: runner.runnerId,
        freshSession: true,
        replacesRunId: target,
        input: {
          type: 'signal',
          actor: { kind: 'user', id: 'owner', name: 'Owner' },
          text: 'Take over the step',
        },
      });
    await expect(replace(runId)).rejects.toMatchObject({
      code: 'RUN_ALREADY_RETRIED',
    });
    // The queued retry is itself replaceable while it waits.
    const next = await replace(retry.id);
    expect(next.outcome).toBe('created');
    expect(await h.services.runs.get(retry.id)).toMatchObject({
      status: 'cancelled',
    });
  });
});
