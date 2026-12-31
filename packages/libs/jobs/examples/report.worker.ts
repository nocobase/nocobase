// An ordinary job declared for a worker thread. This module is loaded on the
// main thread to read `jobName` and again in each worker to run, so its top
// level only declares.
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import { calculate, type ReportHost, type ReportInput } from './report-host.ts';

export default class ReportJob extends WorkerJob<ReportInput, ReportHost> {
  static readonly jobName = 'reports.build';

  override async execute(
    context: JobExecutionContext,
    { host }: WorkerContext<ReportHost>,
  ): Promise<void> {
    const rows = await host.loadRows(this.payload.projectId);
    context.signal.throwIfAborted();
    await host.saveResult(this.payload.projectId, calculate(rows));
    await context.reportProgress(100);
  }
}
