// A native-mode entry. The payload says what to do; `workerData.port`, when
// present, is a MessagePort created for this execution, through which the
// entry tells the test what it received.
import { workerData } from 'node:worker_threads';

import { defineWorker } from '@nocobase/worker-thread/worker';

import { act } from './actions.ts';

defineWorker(async (task, { signal, reportProgress }) => {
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
  if (workerData?.finish) return;
  if (task.kind === 'job' && task.attempt <= (task.payload?.failUntil ?? 0)) {
    throw new TypeError(`attempt ${task.attempt} failed`);
  }
  if (task.payload?.action === 'schedule-progress') {
    await reportProgress(1);
    return;
  }
  await act(task.payload ?? {}, signal, reportProgress);
});
