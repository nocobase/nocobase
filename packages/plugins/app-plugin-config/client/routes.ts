import {
  pageAccess,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';

/** The page's route id, which an application's `routeComponentOverrides` names to replace the page. */
export const CONFIG_ROUTE_ID = '@nocobase/app-plugin-config:config';

/**
 * Application configuration, read-only at `/settings/config`, for whoever may view the `config.application` settings
 * item. It declares no `navigation`, so no menu or settings card links to it. One route: the tab is in the URL's query,
 * so an application replaces the whole page with a `routeComponentOverrides` entry for this route.
 */
export const configRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
      name: 'config',
      path: '/config',
      auth: 'required',
      authz: pageAccess('settings.config'),
      breadcrumb: { title: 'nav.title' },
      componentLoader: () => import('./pages/config/index.js'),
    },
  ]);
