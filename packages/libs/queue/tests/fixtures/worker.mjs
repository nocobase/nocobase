import { isMainThread, parentPort, workerData } from 'node:worker_threads';

parentPort.once('message', ({ channel, message }) => {
  if (isMainThread || channel !== 'report' || message.id !== 42) {
    throw new Error('The Worker did not receive the queue task.');
  }
  if (workerData !== 7) throw new Error('Unexpected workerData.');
  parentPort.postMessage({ type: 'nocobase:queue:completed' });
});
