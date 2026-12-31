import { brotliCompressSync } from 'node:zlib';

import type { WorkerConsumeHandler } from '@nocobase/queue';

import type { createReportHost } from './with-rpc.ts';

const consume: WorkerConsumeHandler<
  { id: number },
  ReturnType<typeof createReportHost>
> = async (_channel, { id }, signal, { host }) => {
  const text = await host.reports.load(id);
  signal.throwIfAborted();
  await host.results.save(id, brotliCompressSync(text));
};

export default consume;
