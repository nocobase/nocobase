import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import {
  validateAppJobsConfig,
  type AppJobsConfig,
} from '@nocobase/app-server/jobs';

/** Single-process persistence. Without default, the built-in local configuration remains selected. */
const jobs: AppConfigFactory<AppJobsConfig> = defineAppConfig({
  fields: {
    default: { type: 'string', references: 'jobs.backends' },
    'backends.*.concurrency': { type: 'number' },
    'backends.*.attempts': { type: 'number' },
    'backends.*.persistence.path': { type: 'string' },
  },
  variants: {
    'backends.*': {
      by: 'adapter',
      fields: {
        memory: ['namespace', 'concurrency', 'attempts', 'persistence'],
      },
    },
  },
  secret: ['backends.*.connection.password', 'backends.*.connection.url'],
  defaults: ({ paths }) => ({
    backends: {
      memory: {
        adapter: 'memory',
        persistence: { path: paths.storage('jobs') },
      },
    },
  }),
  validate: validateAppJobsConfig,
});

export default jobs;
