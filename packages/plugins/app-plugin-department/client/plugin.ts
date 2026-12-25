import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import { departmentRoutes, type DepartmentClientOptions } from './routes.js';

/**
 * Departments & members and Job titles, as tabs of System settings › Departments by default; `routes.settings` and
 * `routes.menu` choose the entries (see `client/routes.ts`).
 */
const department: AppClientPluginFactory<DepartmentClientOptions> =
  defineClientPlugin<DepartmentClientOptions>({
    packageName: '@nocobase/app-plugin-department',
    locales,
    serviceProviders,
    routes: (options) => departmentRoutes(options),
  });

export default department;
