import { parentPort, workerData } from 'node:worker_threads';

export default async function consume(channel, message, signal, { host }) {
  signal.throwIfAborted();
  const { mode, state, attempt, buffer, expected } = workerData ?? {};
  if (
    expected &&
    (channel !== expected.channel || message.id !== expected.id)
  ) {
    throw new Error('The Worker did not receive the queue task.');
  }

  switch (mode) {
    case 'cpu':
      Atomics.store(state, 0, 1);
      while (Atomics.load(state, 1) === 0) {
        // Keep computing until the host releases or terminates the thread.
      }
      Atomics.store(state, 0, 2);
      break;
    case 'retry':
      if (attempt === 1) throw new RangeError('Retry this report.');
      break;
    case 'transfer':
      if (
        new Uint8Array(buffer)[0] !== message.id ||
        process.env.QUEUE_TEST !== channel
      ) {
        throw new Error('Unexpected Worker task or options.');
      }
      // The shared runner must terminate the Worker even with open handles.
      setInterval(() => {}, 1000);
      break;
    case 'keepAlive':
      setInterval(() => {}, 1000);
      break;
    case 'rpc': {
      const report = await host.reports.load(message.id);
      await host.results.save(channel, report);
      break;
    }
  }
  parentPort.postMessage({ type: 'progress', percent: 100 });
}
