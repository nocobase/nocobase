import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { ConfigAuthorizationProvider } from './authorization.js';
import { ConfigProvider } from './config.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ConfigProvider,
  ConfigAuthorizationProvider,
];

export default serviceProviders;
