import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { AppearanceAssetsProvider } from './appearance-assets.js';
import { ConfigAuthorizationProvider } from './authorization.js';
import { ConfigProvider } from './config.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  ConfigProvider,
  ConfigAuthorizationProvider,
  AppearanceAssetsProvider,
];

export default serviceProviders;
