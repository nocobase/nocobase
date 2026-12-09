import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { ConnectionsProvider } from './connections.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ConnectionsProvider,
];

export default serviceProviders;
