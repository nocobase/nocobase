import {
  defineAppRoutes,
  pageAccess,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: AppClientRouteContribution = defineAppRoutes([
  {
    name: 'index',
    path: '/routes-example',
    auth: 'required',
    authz: pageAccess('index'),
    componentLoader: () => import('./pages/routes-example-page.js'),
  },
]);

/**
 * A settings page contributed by the plugin. It joins the built-in System category with `parent`; its path is
 * relative to `/settings`, so it opens at `/settings/routes-example`. The settings page has its own stable page grant.
 */
export const settingsRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
      name: 'exampleSettings',
      authz: pageAccess('settings.routesExample'),
      path: '/routes-example',
      navigation: {
        title: 'settingsTitle',
        description: 'settingsDescription',
      },
      breadcrumb: { title: 'settingsTitle' },
      componentLoader: () => import('./pages/routes-example-settings-page.js'),
    },
  ]);

export default routes;
