import { workerData } from 'node:worker_threads';
import { create, extract } from 'tar';
import type { Job } from './fallback.ts';

const job = workerData as Job;
const options = {
  file: job.file,
  cwd: job.cwd,
  sync: true,
  strict: true,
} as const;
if (job.action === 'extract') {
  const selected = job.entries && new Set(job.entries);
  extract({
    ...options,
    strip: job.strip,
    preservePaths: false,
    preserveOwner: false,
    filter: (name) => !selected || selected.has(name),
  });
} else {
  create(
    {
      ...options,
      noDirRecurse: true,
      gzip: job.gzip,
      portable: job.portable,
      mode: job.mode,
    },
    job.entries!.map((name) => (name.startsWith('@') ? './' + name : name)),
  );
}
