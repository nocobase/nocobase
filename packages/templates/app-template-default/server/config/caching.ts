import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

const caching: AppConfigFactory<CachingConfig> = defineAppConfig({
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
  variants: {
    'providers.*': {
      by: 'driver',
      fields: {
        memory: [
          'defaultTtl',
          'maxTtl',
          'maxSize',
          'checkInterval',
          'useClone',
        ],
      },
    },
  },
});

export default caching;
