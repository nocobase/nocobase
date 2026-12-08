import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  Job,
  type JobExecutor,
  type JobExecutionContext,
} from '@nocobase/jobs';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceToken,
} from '@nocobase/service-provider';
import { SkillProjectsService } from './skill-projects.js';

export interface SkillProjectExports {
  /** Starts the job of an export already recorded as queued. */
  enqueue(exportId: string): Promise<void>;
}

export const skillProjectExportsToken: ServiceToken<SkillProjectExports> =
  createServiceToken<SkillProjectExports>('app/skill-project-exports');

/** Runs a project's export outside the request that asked for it; the export record carries its progress. */
export default class SkillProjectExportsProvider extends ServiceProvider<Application> {
  public readonly name: string = 'app/skill-project-exports';
  private executor: JobExecutor | undefined;
  private job:
    | (new (payload: { exportId: string }) => Job<{ exportId: string }>)
    | undefined;

  public override register(): void {
    this.app.container.singleton(skillProjectExportsToken, () => ({
      enqueue: async (exportId: string) => {
        if (!this.executor || !this.job)
          throw new Error('Project exports have not started.');
        await this.executor.addJob(new this.job({ exportId }));
      },
    }));
  }

  public override async start(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const connection = this.app.container
      .resolve(databaseManagerToken)
      .connection();
    // The job reaches the database through the service it closes over; a job class takes its payload only.
    class ExportProject extends Job<{ exportId: string }> {
      public static readonly jobName: string = 'skillProjects.export';
      public async execute({
        reportProgress,
      }: JobExecutionContext): Promise<void> {
        await new SkillProjectsService(connection).runExport(
          this.payload.exportId,
          reportProgress,
        );
      }
    }
    const executor = this.app.container
      .resolve(jobExecutorServiceToken)
      .getJobExecutor('skill-projects');
    // Register before setup(): setup() starts consuming, and an export queued before a restart must find its handler.
    executor.registerJob(ExportProject);
    await executor.setup();
    this.job = ExportProject;
    this.executor = executor;
  }

  public override async shutdown(): Promise<void> {
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
