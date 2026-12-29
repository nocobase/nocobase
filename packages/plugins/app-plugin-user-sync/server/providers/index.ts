import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { UserSyncProvider } from './user-sync.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  UserSyncProvider,
];

export default serviceProviders;
