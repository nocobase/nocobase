// A module-mode ordinary job, loaded on the main thread for its declaration
// and again in each worker to run.
import { threadId } from 'node:worker_threads';

import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import { act, type Payload } from './actions.ts';

export interface Seen {
  readonly kind: string;
  readonly jobId: string;
  readonly jobName?: string;
  readonly attempt?: number;
  readonly payload: unknown;
  readonly name?: string;
  readonly thread: number;
  readonly firings?: number;
}

export interface Recorder {
  record(seen: Seen): void;
}

export default class ReportWorker extends WorkerJob<Payload, Recorder> {
  static readonly jobName = 'report';

  override async execute(
    context: JobExecutionContext,
    { host }: WorkerContext<Recorder>,
  ): Promise<void> {
    await host.record({
      kind: 'job',
      jobId: context.jobId,
      jobName: context.jobName,
      attempt: context.attempt,
      payload: this.payload,
      thread: threadId,
    });
    if (context.attempt <= (this.payload.failUntil ?? 0)) {
      throw new TypeError(`attempt ${context.attempt} failed`);
    }
    await act(this.payload, context.signal, context.reportProgress);
  }
}

/** A job that uses neither the second parameter nor host methods. */
export class PlainWorker extends WorkerJob<Payload> {
  static readonly jobName = 'plain';

  override async execute(context: JobExecutionContext): Promise<void> {
    await act(this.payload, context.signal, context.reportProgress);
  }
}

/** A job implementing `execute` as a class field rather than a method. */
export class FieldWorker extends WorkerJob<number> {
  static readonly jobName = 'field';

  override execute = async (context: JobExecutionContext): Promise<void> => {
    await context.reportProgress(this.payload);
  };
}
