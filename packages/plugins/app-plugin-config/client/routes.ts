import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';

import { configAccess } from '../shared/access.js';

/** The page's route id, which an application's `routeComponentOverrides` names to replace the page. */
export const CONFIG_ROUTE_ID = '@nocobase/app-plugin-config:config';

/**
 * System settings › System › Application configuration, at `/settings/config`, for whoever may view the
 * `config.application` settings item. One route: the tab is in the URL's query, so an application replaces the whole
 * page with a `routeComponentOverrides` entry for this route.
 */
export const configRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
      name: 'config',
      path: '/config',
      auth: 'required',
      authz: configAccess('read'),
      navigation: {
        title: 'nav.title',
        description: 'nav.description',
        icon: SlidersHorizontal,
      },
      breadcrumb: { title: 'nav.title' },
      componentLoader: () => import('./pages/config/index.js'),
    },
  ]);
