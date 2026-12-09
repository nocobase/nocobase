import { defineWorker } from '@nocobase/worker-thread/worker';

import consume from './worker.mjs';

defineWorker(({ channel, message }, context) =>
  consume(channel, message, context.signal, context),
);
