import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

const caching: AppConfigFactory<CachingConfig> = defineAppConfig({
  fields: {
    default: { references: 'caching.providers' },
    'providers.*.maxSize': { type: 'number' },
    'providers.*.useClone': { type: 'boolean' },
  },
  secret: ['providers.*.connection.password', 'providers.*.connection.url'],
  defaults: {
    default: 'memory',
    providers: {
      memory: {
        driver: 'memory',
        defaultTtl: '5m',
        maxSize: 2_000,
        useClone: true,
      },
    },
  },
});

export default caching;
