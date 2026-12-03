import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { TableViewsProvider } from './table-views.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  TableViewsProvider,
];

export default serviceProviders;
