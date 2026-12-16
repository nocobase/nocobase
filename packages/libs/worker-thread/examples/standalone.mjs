import { runWorker } from '@nocobase/worker-thread';

console.log(
  await runWorker({
    entry: new URL('./sum-worker.mjs', import.meta.url),
    task: [1, 2, 3],
  }),
);
