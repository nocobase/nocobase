import {
  defineSystemSettingsRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { pageAccess, actionAccess } from '@nocobase/authorization/core';
import { ListFilter } from 'lucide-react';

const routes: readonly AppClientRouteContribution[] = [
  defineSystemSettingsRoutes([
    {
      parent: '@nocobase/app-plugin-authorization:permissionManagement',
      name: 'settingsDefaultAccess',
      path: '/default-access',
      auth: 'required',
      authz: pageAccess('settings.defaultAccess'),
      navigation: { title: 'resourceTitle', icon: ListFilter },
      breadcrumb: { title: 'resourceTitle' },
      componentLoader: () => import('./data-rules.js'),
      children: [
        {
          name: 'settingsDefaultAccessCreate',
          path: 'create',
          authz: actionAccess('authorization.defaultAccess', 'create'),
          componentLoader: () => import('./default-access-form.js'),
        },
        {
          name: 'settingsDefaultAccessEdit',
          path: ':key/edit',
          componentLoader: () => import('./default-access-form.js'),
        },
      ],
    },
  ]),
];
export default routes;
