import { PeopleProvider } from './people.js';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';

import { DepartmentServiceProvider } from './department.js';

export const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DepartmentServiceProvider,
  PeopleProvider,
];

export default serviceProviders;
