import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { Stamp } from 'lucide-react';

import { businessResource } from '../shared/access.js';

const view = (business: 'approvalFlows.flows' | 'approvalFlows.documents') =>
  ({ resource: businessResource(business), action: 'view' }) as const;

const tasks = () => import('./pages/center/tasks.js');

export const centerRoutes: AppClientRouteContribution = defineAppRoutes([
  {
    name: 'approvals',
    path: '/approvals',
    auth: 'required',
    authz: 'skip',
    breadcrumb: { title: 'nav.center' },
    componentLoader: () => import('./pages/center/layout.js'),
    // Fixed segments, so they rank before the approval's page at `/approvals/:id`.
    children: [
      { name: 'approvals-pending', path: 'pending', componentLoader: tasks },
      { name: 'approvals-done', path: 'done', componentLoader: tasks },
      { name: 'approvals-mine', path: 'mine', componentLoader: tasks },
      { name: 'approvals-cc', path: 'cc', componentLoader: tasks },
      {
        name: 'approvals-new',
        path: 'new',
        componentLoader: () => import('./pages/center/start.js'),
      },
      {
        name: 'approvals-new-form',
        path: 'new/:key',
        componentLoader: () => import('./pages/center/start-form.js'),
      },
    ],
  },
  {
    name: 'approvals-document',
    path: '/approvals/:id',
    auth: 'required',
    authz: 'skip',
    componentLoader: () => import('./pages/center/document.js'),
  },
]);

export const adminRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      name: 'approvals-admin',
      path: '/approvals',
      parent: SYSTEM_SETTINGS_CATEGORIES.automation,
      auth: 'required',
      authz: [view('approvalFlows.documents'), view('approvalFlows.flows')],
      navigation: {
        title: 'nav.admin',
        description: 'nav.adminDescription',
        icon: Stamp,
      },
      breadcrumb: { title: 'nav.admin' },
      componentLoader: () => import('./pages/admin/home.js'),
      children: [
        {
          name: 'approvals-admin-flows',
          path: 'flows',
          authz: view('approvalFlows.flows'),
          componentLoader: () => import('./pages/admin/list.js'),
          children: [
            {
              name: 'approvals-designer-home',
              path: ':key',
              presentation: { kind: 'child-page' },
              componentLoader: () => import('./pages/admin/version-page.js'),
            },
            {
              name: 'approvals-designer-version',
              path: ':key/:version',
              presentation: { kind: 'child-page' },
              componentLoader: () => import('./pages/admin/version-page.js'),
            },
            {
              name: 'approvals-designer',
              path: ':key/:version/:tab',
              presentation: { kind: 'child-page' },
              componentLoader: () => import('./pages/admin/version-page.js'),
            },
          ],
        },
        {
          name: 'approvals-admin-list',
          path: 'items',
          authz: view('approvalFlows.documents'),
          componentLoader: () => import('./pages/admin/documents.js'),
        },
        {
          name: 'approvals-admin-item',
          path: 'items/:id',
          authz: view('approvalFlows.documents'),
          componentLoader: () => import('./pages/center/document.js'),
        },
      ],
    },
  ]);

const routes: readonly AppClientRouteContribution[] = [
  centerRoutes,
  adminRoutes,
];

export default routes;
