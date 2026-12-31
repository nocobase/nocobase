import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';

import { createQueueService } from '@nocobase/queue';
import { createWorkerRpc } from '@nocobase/worker-thread';

import type consume from './report-consumer.ts';

export function createReportHost(
  reports: ReadonlyMap<number, string>,
  save: (id: number, contents: Uint8Array) => void,
) {
  return {
    reports: {
      load(id: number) {
        const report = reports.get(id);
        if (report === undefined)
          throw new Error(`Report ${id} was not found.`);
        return report;
      },
    },
    results: { save },
  };
}

const storagePath = await mkdtemp(join(tmpdir(), 'queue-worker-example-'));
const queue = createQueueService(undefined, {
  appName: 'example',
  storagePath,
});
try {
  const reports = new Map([[42, 'Quarterly report']]);
  type Report = { id: number; contents: Uint8Array };
  let saveReport!: (report: Report) => void;
  const result = new Promise<Report>((resolve) => {
    saveReport = resolve;
  });
  const rpc = createWorkerRpc(
    createReportHost(reports, (id, contents) => saveReport({ id, contents })),
  );
  const handler = queue.createWorker<typeof consume>(
    new URL('./report-consumer.ts', import.meta.url),
    { rpc },
  );
  const unregister = queue.consumer('reports').consume(handler);
  await queue.setup();
  await queue.producer('reports').publish('compress', { id: 42 });
  const { id, contents } = await result;
  await unregister();
  console.log(`Report ${id}: ${brotliDecompressSync(contents).toString()}`);
} finally {
  await queue.shutdown();
  await rm(storagePath, { recursive: true, force: true });
}
