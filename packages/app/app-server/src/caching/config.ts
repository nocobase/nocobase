import {
  cacheProviderConfigFields,
  cacheProviderConfigAliases,
} from '@nocobase/caching';
import type { AppConfig } from '../config/index.js';

export type { CachingConfig } from '@nocobase/caching';

/** Register the built-in caching variant even when the application only declares defaults. */
export function registerCachingConfig(config: AppConfig): void {
  config.defineSections(
    new Map([
      [
        'caching',
        {
          validators: [],
          public: [],
          variants: {
            'providers.*': {
              by: 'driver',
              fields: cacheProviderConfigFields,
              aliases: cacheProviderConfigAliases,
            },
          },
        },
      ],
    ]),
  );
}
