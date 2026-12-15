import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import { ORGANIZATION_NAMESPACE } from '../shared/access.js';
import locales from './locales/index.js';
import { organizationRoutes } from './routes.js';

/**
 * Registers the plugin's locales and the Organization category of System settings with its two pages, Departments and
 * Members (`client/routes.ts`). An application or another plugin replaces either page with `routeComponentOverrides`
 * and the ids in `ORGANIZATION_ROUTES`.
 */
const organization: AppClientPluginFactory = defineClientPlugin({
  packageName: ORGANIZATION_NAMESPACE,
  locales,
  routes: [organizationRoutes],
});

export default organization;
