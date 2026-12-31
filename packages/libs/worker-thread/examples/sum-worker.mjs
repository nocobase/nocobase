import { defineWorker } from '@nocobase/worker-thread/worker';

defineWorker((numbers, { signal }) => {
  signal.throwIfAborted();
  return numbers.reduce((sum, value) => sum + value, 0);
});
