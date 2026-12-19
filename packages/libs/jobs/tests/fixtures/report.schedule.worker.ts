// A module-mode schedule job: still a plain object.
import { threadId } from 'node:worker_threads';

import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

import { act, type Payload } from './actions.ts';
import type { Recorder } from './report.worker.ts';

// Module state: each firing runs in a new thread, so it never accumulates.
let firings = 0;

const schedule: WorkerScheduleJob<Payload, Recorder> = {
  name: 'daily-report',
  options: { every: 200, limit: 3 },
  payload: { ms: 150, tag: 'declared' },
  async execute(context, { host }) {
    firings += 1;
    await host.record({
      kind: 'schedule',
      jobId: context.jobId,
      payload: this.payload,
      name: this.name,
      thread: threadId,
      firings,
    });
    await act(this.payload, context.signal);
  },
};

export default schedule;
