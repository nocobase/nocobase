import { DirectoryProvider } from './directory.js';
import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { DepartmentProvider } from './department.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  DepartmentProvider,
  DirectoryProvider,
];

export default serviceProviders;
