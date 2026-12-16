import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { ConfigSyncService } from './sync.js';

/** This instance's configuration synchronization: writes that announce themselves and node status. */
export const configSyncToken: ServiceToken<ConfigSyncService> =
  createServiceToken<ConfigSyncService>('@nocobase/app-plugin-config/sync');
