import { Worker } from 'node:worker_threads';
import { TarError } from './backend.ts';

export type Job = {
  file: string;
  cwd: string;
  entries?: string[];
} & (
  | { action: 'extract'; strip?: number }
  | { action: 'create'; gzip: boolean; portable?: boolean; mode?: number }
);

// Keep synchronous node-tar off the caller's event loop. Its async writer
// can leave an unsettled promise on large deployment trees.
export function fallback(job: Job, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL(
        import.meta.url.endsWith('.ts') ? './node-tar.ts' : './node-tar.js',
        import.meta.url,
      ),
      { workerData: job, execArgv: [] },
    );
    const cancel = () => {
      void worker.terminate();
    };
    signal.addEventListener('abort', cancel, { once: true });
    let failed = false;
    worker.on('error', () => {
      failed = true;
    });
    worker.once('exit', (code) => {
      signal.removeEventListener('abort', cancel);
      if (failed || code || signal.aborted)
        reject(new TarError('ARCHIVE_FAILED'));
      else resolve();
    });
  });
}
