import { createWorkerRpc } from '@nocobase/worker-thread';
import { expectTypeOf } from 'vitest';

import {
  type ConsumeHandler,
  type QueueService,
  type WorkerConsumeHandler,
} from '@nocobase/queue';

type Message = { projectId: number };
type Host = {
  reports: { load: (id: number) => Promise<string> };
  results: { save: (id: number, text: string) => void };
};
type Consumer = WorkerConsumeHandler<Message, Host>;

declare const queue: QueueService;
const entry = new URL('./report-worker.js', import.meta.url);
const reports = { load: (id: number) => String(id) };
const results = { save: async (_id: number, _text: string) => {} };

const rpc = createWorkerRpc({
  reports,
  results,
  settings: { locale: () => 'en-US' },
});
const handler = queue.createWorker<Consumer>(entry, {
  rpc,
  workerOptions: (_channel, message) => ({
    workerData: message.projectId,
  }),
});
expectTypeOf(handler).toEqualTypeOf<ConsumeHandler<Message>>();
queue.consumer('reports').consume(handler);

queue.createWorker<Consumer>(entry, {
  rpc: createWorkerRpc({
    reports: { load: async (id: string | number) => String(id) },
    results,
  }),
});

const missingMethod = createWorkerRpc({ reports, results: {} });
const incompatibleParameter = createWorkerRpc({
  reports: { load: (id: string) => id },
  results,
});
const incompatibleResult = createWorkerRpc({
  reports: { load: async (id: number) => id },
  results,
});

// @ts-expect-error The exported consumer needs host methods.
queue.createWorker<Consumer>(entry);
// @ts-expect-error Options without an RPC cannot satisfy the host contract.
queue.createWorker<Consumer>(entry, { workerOptions: {} });
// @ts-expect-error The host must provide results.save.
queue.createWorker<Consumer>(entry, { rpc: missingMethod });
// @ts-expect-error The host must accept a numeric report ID.
queue.createWorker<Consumer>(entry, { rpc: incompatibleParameter });
// @ts-expect-error The worker receives text from reports.load.
queue.createWorker<Consumer>(entry, { rpc: incompatibleResult });
// @ts-expect-error The caller must use the consumer's message type.
void handler('generate', { projectId: '42' }, new AbortController().signal);

const withoutContext = queue.createWorker<ConsumeHandler<Message>>(entry);
expectTypeOf(withoutContext).toEqualTypeOf<ConsumeHandler<Message>>();
queue.createWorker<WorkerConsumeHandler<Message>>(entry);
queue.createWorker<() => Promise<void>>(entry);
queue.createWorker<Message>(entry, { mode: 'native' });
queue.createWorker<Message>(entry, { mode: 'native', rpc });
