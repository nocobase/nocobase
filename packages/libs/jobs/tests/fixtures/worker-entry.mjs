// A worker entry for the createWorker tests. The payload says what to do;
// `workerData.port`, when present, is a MessagePort created for this
// execution, through which the entry tells the test what it received.
import { setTimeout as sleep } from 'node:timers/promises';
import { workerData } from 'node:worker_threads';

import { runJobWorker } from '../../src/worker.ts';

function spin(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* Blocks this thread only. */
  }
}

runJobWorker(async (task) => {
  const port = workerData?.port;
  port?.postMessage({
    kind: task.kind,
    jobId: task.jobId,
    jobName: task.jobName,
    attempt: task.kind === 'job' ? task.attempt : undefined,
    payload: task.payload,
    token: workerData.token,
  });
  port?.close();
  const { action = 'spin', ms = 0, failUntil = 0 } = task.payload ?? {};
  if (task.kind === 'job' && task.attempt <= failUntil) {
    throw new TypeError(`attempt ${task.attempt} failed`);
  }
  if (action === 'progress') {
    spin(ms);
    await task.reportProgress(50);
    spin(ms);
    await task.reportProgress(100);
  } else if (action === 'spin') {
    spin(ms);
  } else if (action === 'forever') {
    for (;;) spin(1000);
  } else if (action === 'cooperate') {
    await new Promise((resolve) =>
      task.signal.addEventListener('abort', resolve),
    );
    task.signal.throwIfAborted();
  } else if (action === 'timer') {
    // Node rejects with an AbortError whose cause is the signal's reason.
    await sleep(60_000, undefined, { signal: task.signal });
  } else if (action === 'timeout') {
    // A business timeout of its own stays an ordinary failure.
    await sleep(60_000, undefined, { signal: AbortSignal.timeout(100) });
  } else if (action === 'interrupt') {
    // What an entry throws to say it stopped for the abort.
    await new Promise((resolve) =>
      task.signal.addEventListener('abort', resolve),
    );
    throw Object.assign(new Error('stopped'), { name: 'JobInterruptedError' });
  } else if (action === 'exit-on-abort') {
    // Stops for the abort by exiting, without a result.
    if (!task.signal.aborted) {
      await new Promise((resolve) =>
        task.signal.addEventListener('abort', resolve),
      );
    }
    process.exit(0);
  } else if (action === 'finish-after-abort') {
    await new Promise((resolve) =>
      task.signal.addEventListener('abort', resolve),
    );
  } else if (action === 'fail') {
    throw new RangeError('computation failed');
  } else if (action === 'exit') {
    process.exit(3);
  } else if (action === 'bad-progress') {
    await task.reportProgress(150);
  } else if (action === 'silent') {
    // Never settles: only the result message ends the execution.
    await new Promise(() => {});
  }
});
