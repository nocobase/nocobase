import {
  defineSystemSettingsRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { pageAccess } from '@nocobase/authorization/core';
import { ListFilter } from 'lucide-react';

const routes: readonly AppClientRouteContribution[] = [
  defineSystemSettingsRoutes([
    {
      parent: '@nocobase/app-plugin-authorization:permissionManagement',
      name: 'settingsRestrictionRules',
      path: '/restriction-rules',
      auth: 'required',
      authz: pageAccess('settings.restrictionRules'),
      navigation: { title: 'resourceTitle', icon: ListFilter },
      breadcrumb: { title: 'resourceTitle' },
      componentLoader: () => import('./data-rules.js'),
    },
  ]),
];
export default routes;
