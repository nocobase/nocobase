import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { ConfigProvider } from './config.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ConfigProvider,
];

export default serviceProviders;
