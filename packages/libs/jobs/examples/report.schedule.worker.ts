// A schedule job declared for a worker thread: the same object shape as any
// schedule job, with a second `execute` parameter for host methods.
import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

import { calculate, type ReportHost, type ReportInput } from './report-host.ts';

const schedule: WorkerScheduleJob<ReportInput, ReportHost> = {
  name: 'daily-report',
  options: { cron: '0 2 * * *' },
  payload: { projectId: 'p1' },
  async execute(context, { host }) {
    const rows = await host.loadRows(this.payload.projectId);
    context.signal.throwIfAborted();
    await host.saveResult(this.payload.projectId, calculate(rows));
  },
};

export default schedule;
