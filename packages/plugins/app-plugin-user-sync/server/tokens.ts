import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { UserSyncSourceTypeRegistry } from './source-types.js';

/** The kinds of sync source. A source plugin registers its own in `boot()` and removes it in `shutdown()`. */
export const userSyncSourceTypesToken: ServiceToken<UserSyncSourceTypeRegistry> =
  createServiceToken<UserSyncSourceTypeRegistry>(
    '@nocobase/app-plugin-user-sync/source-types',
  );
