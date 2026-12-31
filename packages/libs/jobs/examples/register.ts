// Registers both report workers with an application's jobs service.
import { createWorkerRpc, type JobExecutorService } from '@nocobase/jobs';

import { createReportHost, type ReportServices } from './report-host.ts';
import type reportSchedule from './report.schedule.worker.ts';
import type ReportWorker from './report.worker.ts';

export async function registerReports(
  jobs: JobExecutorService,
  services: ReportServices,
) {
  // One configuration serves every execution; each gets its own connection.
  const rpc = createWorkerRpc(createReportHost(services));

  const ReportJob = await jobs.createWorker<typeof ReportWorker>(
    new URL('./report.worker.ts', import.meta.url),
    { rpc },
  );
  const executor = jobs.getJobExecutor('@acme/app-plugin-reports');
  executor.registerJob(ReportJob);
  await executor.setup();

  const schedule = await jobs.createWorker<typeof reportSchedule>(
    new URL('./report.schedule.worker.ts', import.meta.url),
    { rpc },
  );
  const scheduler = jobs.getScheduleExecutor('@acme/app-plugin-reports');
  await scheduler.addJob(schedule);
  await scheduler.setup();

  return {
    /** Queues one report; it runs in a worker thread when it is claimed. */
    build: (projectId: string) => executor.addJob(new ReportJob({ projectId })),
  };
}
