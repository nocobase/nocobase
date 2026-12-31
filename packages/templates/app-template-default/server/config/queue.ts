import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import {
  validateAppQueueConfig,
  type AppQueueConfig,
} from '@nocobase/app-server/queue';

/** Single-process persistence. Without default, the built-in local configuration remains selected. */
const queue: AppConfigFactory<AppQueueConfig> = defineAppConfig({
  fields: {
    default: { type: 'string', references: 'queue.backends' },
    'backends.*.concurrency': { type: 'number' },
    'backends.*.attempts': { type: 'number' },
    'backends.*.persistence.path': { type: 'string' },
    'backends.*.rateLimit': { type: 'object' },
    'backends.*.setupTimeoutMs': { type: 'number' },
    'backends.*.shutdownTimeoutMs': { type: 'number' },
    'backends.*.cancellationGraceMs': { type: 'number' },
    'backends.*.removeOnComplete': { type: 'object' },
    'backends.*.removeOnFail': { type: 'object' },
    'backends.*.backoff': { type: 'object' },
  },
  variants: {
    'backends.*': {
      by: 'adapter',
      fields: {
        inMemory: [
          'queueBackend',
          'namespace',
          'concurrency',
          'attempts',
          'persistence',
          'rateLimit',
          'removeOnComplete',
          'removeOnFail',
          'backoff',
          'setupTimeoutMs',
          'shutdownTimeoutMs',
          'cancellationGraceMs',
        ],
      },
    },
  },
  secret: ['backends.*.connection.password', 'backends.*.connection.url'],
  defaults: ({ paths }) => ({
    backends: {
      memory: {
        adapter: 'inMemory',
        persistence: { path: paths.storage('queue') },
      },
    },
  }),
  validate: validateAppQueueConfig,
});

export default queue;
