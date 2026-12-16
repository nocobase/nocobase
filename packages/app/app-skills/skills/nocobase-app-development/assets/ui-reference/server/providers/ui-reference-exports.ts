import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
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
import manifest from '../../package.json' with { type: 'json' };
import { UiReferenceService } from './ui-reference.js';

export interface UiReferenceExports {
  /** Starts the job of an export already recorded as queued. */
  enqueue(exportId: string): Promise<void>;
}

export const uiReferenceExportsToken: ServiceToken<UiReferenceExports> =
  createServiceToken<UiReferenceExports>('app/ui-reference-exports');

/** Runs a project's export outside the request that asked for it; the export record carries its progress. */
export default class UiReferenceExportsProvider extends ServiceProvider<Application> {
  public readonly name: string = 'app/ui-reference-exports';
  private executor: JobExecutor | undefined;
  private job:
    | (new (payload: { exportId: string }) => Job<{ exportId: string }>)
    | undefined;

  public override register(): void {
    this.app.container.singleton(uiReferenceExportsToken, () => ({
      enqueue: async (exportId: string) => {
        if (!this.executor || !this.job)
          throw new Error('Project exports have not started.');
        await this.executor.addJob(new this.job({ exportId }));
      },
    }));
  }

  public override async boot(): Promise<void> {
    const ns = manifest.name;
    this.app.container.resolve(authorizationToken).resources.define({
      id: 'uiReference',
      title: { ns, key: 'uiReference.title' },
      usedOn: ['ui-reference'],
      actions: {
        read: { title: { ns, key: 'uiReference.readRecords' } },
        manage: {
          title: { ns, key: 'uiReference.manageRecords' },
          humanOnly: { ns, key: 'uiReference.personRequired' },
          requires: ['read'],
        },
      },
    });
  }

  public override async start(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const connection = this.app.container
      .resolve(databaseManagerToken)
      .connection();
    // The job reaches the database through the service it closes over; a job class takes its payload only.
    class ExportProject extends Job<{ exportId: string }> {
      public static readonly jobName: string = 'uiReference.export';
      public async execute({
        reportProgress,
      }: JobExecutionContext): Promise<void> {
        await new UiReferenceService(connection).runExport(
          this.payload.exportId,
          reportProgress,
        );
      }
    }
    const executor = this.app.container
      .resolve(jobExecutorServiceToken)
      .getJobExecutor('ui-reference');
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
