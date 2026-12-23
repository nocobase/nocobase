import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MailCapacityError,
  MailExecutions,
  runMailExecution,
} from '../src/execution.js';

afterEach(() => vi.useRealTimers());

describe('mail execution capacity', () => {
  it('keeps four uncooperative operations across repeated timeout windows and stop', async () => {
    vi.useFakeTimers();
    const executions = new MailExecutions(4, 20);
    const release: Array<() => void> = [];
    const signals: AbortSignal[] = [];
    const submit = () =>
      executions.submit((signal) => {
        signals.push(signal);
        return new Promise<void>((resolve) => release.push(resolve));
      });
    for (let i = 0; i < 4; i++) expect(submit()).toBeDefined();
    await vi.advanceTimersByTimeAsync(21);
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 4; i++) expect(submit()).toBeUndefined();
      await vi.advanceTimersByTimeAsync(21);
      expect(executions.inFlight).toBe(4);
    }
    executions.stop();
    expect(signals.every((signal) => signal.aborted)).toBe(true);
    expect(executions.inFlight).toBe(4);
    expect(submit()).toBeUndefined();
    let finished = false;
    const waiting = executions.wait().then(() => {
      finished = true;
    });
    await vi.advanceTimersByTimeAsync(5_001);
    expect(finished).toBe(false);
    expect(executions.inFlight).toBe(4);
    release.forEach((finish) => finish());
    await vi.advanceTimersByTimeAsync(0);
    await waiting;
    expect(executions.inFlight).toBe(0);
    expect(submit()).toBeUndefined();
  });

  it('reclaims capacity on late rejection without an unhandled rejection', async () => {
    const executions = new MailExecutions(1, 10);
    let reject!: (error: Error) => void;
    const first = executions.submit(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        }),
    )!;
    await Promise.resolve();
    reject(new Error('Synthetic failure'));
    await expect(first.completion).rejects.toThrow('Synthetic failure');
    expect(executions.inFlight).toBe(0);
    const next = executions.submit(async () => 'accepted');
    expect(next).toBeDefined();
    await expect(next!.completion).resolves.toBe('accepted');
    executions.stop();
  });
});

it('waits for original work after stop without releasing its slot', async () => {
  const executions = new MailExecutions(1);
  const completion = Promise.withResolvers<void>();
  const execution = executions.submit((signal) => {
    expect(signal.aborted).toBe(false);
    return completion.promise;
  })!;
  await Promise.resolve();
  executions.stop();
  expect(execution.signal.aborted).toBe(true);
  expect(executions.submit(async () => undefined)).toBeUndefined();
  let waited = false;
  const waiting = executions.wait().then(() => {
    waited = true;
  });
  await Promise.resolve();
  expect(waited).toBe(false);
  expect(executions.inFlight).toBe(1);
  completion.resolve();
  await Promise.all([execution.completion, waiting]);
  expect(executions.inFlight).toBe(0);
});

describe('mail execution queue', () => {
  it('starts queued work when a slot frees and refuses work beyond the queue', async () => {
    const executions = new MailExecutions(1, 1_000, { size: 1 });
    const first = Promise.withResolvers<string>();
    const running = executions.submit(() => first.promise)!;
    const started = vi.fn(async () => 'second');
    const queued = executions.submit(started)!;
    expect(executions.submit(async () => 'third')).toBeUndefined();
    await Promise.resolve();
    expect(started).not.toHaveBeenCalled();
    expect(executions.queued).toBe(1);
    first.resolve('first');
    await expect(running.completion).resolves.toBe('first');
    await expect(queued.completion).resolves.toBe('second');
    expect(executions.inFlight).toBe(0);
    executions.stop();
  });

  it('expires a queued wait without starting it while uncooperative work keeps its slot', async () => {
    vi.useFakeTimers();
    const executions = new MailExecutions(1, 20, { size: 4, timeoutMs: 50 });
    const release = Promise.withResolvers<void>();
    executions.submit(() => release.promise);
    const started = vi.fn(async () => undefined);
    const queued = executions.submit(started)!;
    const outcome = queued.completion.catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(51);
    expect(await outcome).toMatchObject({ code: 'MAIL_QUEUE_TIMEOUT' });
    expect(started).not.toHaveBeenCalled();
    expect(executions.inFlight).toBe(1);
    expect(executions.queued).toBe(0);
    release.resolve();
    await executions.wait();
    executions.stop();
  });

  it('drops a queued submission when its caller gives up or the transport stops', async () => {
    const executions = new MailExecutions(1, 1_000, { size: 4 });
    const release = Promise.withResolvers<void>();
    executions.submit(() => release.promise);
    const cancel = new AbortController();
    const started = vi.fn(async () => undefined);
    const abandoned = executions.submit(started, { signal: cancel.signal })!;
    const waiting = executions.submit(started)!;
    cancel.abort();
    await expect(abandoned.completion).rejects.toBeInstanceOf(
      MailCapacityError,
    );
    await expect(abandoned.completion).rejects.toMatchObject({
      code: 'MAIL_QUEUE_ABORTED',
    });
    executions.stop();
    await expect(waiting.completion).rejects.toMatchObject({
      code: 'MAIL_TRANSPORT_CLOSED',
    });
    release.resolve();
    await executions.wait();
    expect(started).not.toHaveBeenCalled();
  });

  it("refuses a queued submission that has not started by its caller's start-by time and never starts it later", async () => {
    vi.useFakeTimers();
    const executions = new MailExecutions(1, 1_000, {
      size: 4,
      timeoutMs: 60_000,
    });
    const release = Promise.withResolvers<void>();
    executions.submit(() => release.promise);
    const started = vi.fn(async () => undefined);
    const late = executions.submit(started, { startBy: Date.now() + 50 })!;
    const outcome = late.completion.catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(51);
    expect(await outcome).toMatchObject({ code: 'MAIL_QUEUE_TIMEOUT' });
    const expired = executions.submit(started, { startBy: Date.now() - 1 })!;
    await expect(expired.completion).rejects.toMatchObject({
      code: 'MAIL_QUEUE_TIMEOUT',
    });
    release.resolve();
    await executions.wait();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(started).not.toHaveBeenCalled();
    executions.stop();
  });

  it('refuses an expired submission when a slot frees before its timer runs, and starts the next one', async () => {
    vi.useFakeTimers();
    const executions = new MailExecutions(1, 1_000, { size: 4 });
    const release = Promise.withResolvers<void>();
    executions.submit(() => release.promise);
    const expiredWork = vi.fn(async () => 'expired');
    const nextWork = vi.fn(async () => 'next');
    const expired = executions.submit(expiredWork, {
      startBy: Date.now() + 50,
    })!;
    const outcome = expired.completion.catch((error: unknown) => error);
    const next = executions.submit(nextWork)!;
    // The clock passes the start-by time, but its timer has not run yet when the slot frees.
    vi.setSystemTime(Date.now() + 100);
    release.resolve();
    await Promise.resolve();
    await Promise.resolve();
    await expect(next.completion).resolves.toBe('next');
    expect(await outcome).toMatchObject({ code: 'MAIL_QUEUE_TIMEOUT' });
    expect(expiredWork).not.toHaveBeenCalled();
    // A free slot does not admit a submission whose start-by time has passed either.
    const idle = executions.submit(expiredWork, { startBy: Date.now() - 1 })!;
    await expect(idle.completion).rejects.toMatchObject({
      code: 'MAIL_QUEUE_TIMEOUT',
    });
    await vi.runAllTimersAsync();
    expect(expiredWork).not.toHaveBeenCalled();
    executions.stop();
  });

  it('does not send a submission whose start-by time passes after it was admitted and before it starts', async () => {
    vi.useFakeTimers();
    const executions = new MailExecutions(1, 1_000, { size: 4 });
    const send = vi.fn(async () => ({ status: 'sent' as const }));
    const result = runMailExecution(
      executions,
      send,
      { startBy: Date.now() + 50 },
      () => false,
    );
    // Synchronous work right after the submission crosses the start-by time before the work gets its first turn.
    vi.setSystemTime(Date.now() + 100);
    await expect(result).resolves.toMatchObject({
      status: 'failed',
      disposition: 'same_provider',
      error: { code: 'MAIL_QUEUE_TIMEOUT' },
    });
    expect(send).not.toHaveBeenCalled();
    // The slot it held is free again: the next submission sends.
    await expect(
      runMailExecution(executions, send, {}, () => false),
    ).resolves.toEqual({ status: 'sent' });
    expect(send).toHaveBeenCalledTimes(1);
    executions.stop();
  });
});

it.each([Infinity, 1.5, 2147483648])('rejects invalid timer delay %s', (ms) => {
  expect(() => new MailExecutions(1, ms)).toThrow();
  expect(() => new MailExecutions(1, 1, { timeoutMs: ms })).toThrow();
});
