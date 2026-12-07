import { defineWorker } from '@nocobase/worker-thread/worker';
import type { ReportHost, ReportInput, ReportResult } from './with-rpc.ts';

defineWorker<ReportInput, ReportResult, ReportHost, number>(
  async ({ projectId }, { host, reportProgress, signal }) => {
    const [amounts, currency] = await Promise.all([
      host.reports.rows.load(projectId),
      host.settings.currency(projectId),
    ]);
    signal.throwIfAborted();
    const total = amounts.reduce((sum, amount) => sum + amount, 0);
    await reportProgress(100);
    return { total, currency };
  },
);
