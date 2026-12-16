import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { Palette } from 'lucide-react';

import { APPEARANCE_PAGE_ACCESS } from '../shared/access.js';

/** The page's route id, which an application's `routeComponentOverrides` names to replace the page. */
export const CONFIG_ROUTE_ID = '@nocobase/app-plugin-config:config';

/**
 * Application configuration, read-only at `/settings/config`, open to every signed-in person: no role grants it, so
 * roles and permissions list nothing for it. It declares no `navigation`, so no menu or settings card links to it. One route: the tab is in the URL's query,
 * so an application replaces the whole page with a `routeComponentOverrides` entry for this route.
 */
export const configRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
      name: 'config',
      path: '/config',
      auth: 'required',
      authz: 'skip',
      breadcrumb: { title: 'nav.title' },
      componentLoader: () => import('./pages/config/index.js'),
    },
  ]);

/**
 * Interface and appearance, in the first category of System settings: what everyone sees of the application, changed
 * through `/api/config/appearance`.
 */
export const appearanceRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      name: 'appearance',
      path: '/appearance',
      auth: 'required',
      authz: APPEARANCE_PAGE_ACCESS,
      navigation: { title: 'sections.client.title', icon: Palette },
      breadcrumb: { title: 'sections.client.title' },
      componentLoader: () => import('./pages/settings/appearance.js'),
    },
  ]);
