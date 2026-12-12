import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { IntegrationsProvider } from './integrations.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  IntegrationsProvider,
];

export default serviceProviders;
