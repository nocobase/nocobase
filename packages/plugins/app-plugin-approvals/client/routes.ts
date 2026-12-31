import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import {
  CircleCheckBig,
  ClipboardCheck,
  Inbox,
  Mail,
  Plus,
  Send,
  Stamp,
} from 'lucide-react';

import {
  businessResource,
  SETTINGS_APPROVALS_PAGE_ID,
} from '../shared/access.js';
import {
  useApprovalTodoBadge,
  useCcUnreadBadge,
  usePendingBadge,
  useReturnedBadge,
} from './hooks/use-task-counts.js';

const view = (business: 'approvalFlows.flows' | 'approvalFlows.documents') =>
  ({ resource: businessResource(business), action: 'view' }) as const;

const tasks = () => import('./pages/center/tasks.js');

export const centerRoutes: AppClientRouteContribution = defineAppRoutes([
  {
    name: 'approvals',
    path: '/approvals',
    auth: 'required',
    authz: 'skip',
    // A list beside its document takes the whole column.
    layout: 'fullWidth',
    breadcrumb: { title: 'nav.center' },
    // Shown in the main sidebar by default once registered; hide with `hide('@nocobase/app-plugin-approvals:approvals')`
    // in `client/config/app-menu.ts`.
    navigation: {
      title: 'nav.center',
      icon: ClipboardCheck,
      order: 100,
      badge: useApprovalTodoBadge,
    },
    // The center's own sidebar: Back, "Start an approval", the lists with the approvals each holds, and approval
    // management in the footer, which shows only to people its `authz` admits.
    sidebar: {
      contentLoader: () => import('./components/center-sidebar.js'),
      primaryAction: { routeId: 'approvals-new' },
      footerItems: [
        { routeId: 'approvals-admin', title: 'nav.administration', order: 100 },
      ],
    },
    // `/approvals` opens "Waiting for me", replacing the address so Back does not return to it.
    defaultChild: 'approvals-pending',
    componentLoader: () => import('./pages/center/layout.js'),
    // Fixed segments, so they rank before the approval's page at `/approvals/:id`.
    children: [
      {
        // A heading in the sidebar without a path of its own: the lists keep `/approvals/<box>`.
        name: 'approvals-tasks',
        navigation: { title: 'nav.groupApprovals', order: 10 },
        children: [
          {
            name: 'approvals-pending',
            path: 'pending',
            navigation: {
              title: 'center.tabs.pending',
              icon: Inbox,
              order: 10,
              badge: usePendingBadge,
            },
            componentLoader: tasks,
          },
          {
            name: 'approvals-mine',
            path: 'mine',
            navigation: {
              title: 'center.tabs.mine',
              icon: Send,
              order: 20,
              badge: useReturnedBadge,
            },
            componentLoader: tasks,
          },
          {
            name: 'approvals-done',
            path: 'done',
            navigation: {
              title: 'center.tabs.done',
              icon: CircleCheckBig,
              order: 30,
            },
            componentLoader: tasks,
          },
          {
            name: 'approvals-cc',
            path: 'cc',
            navigation: {
              title: 'center.tabs.cc',
              icon: Mail,
              order: 40,
              badge: useCcUnreadBadge,
            },
            componentLoader: tasks,
          },
        ],
      },
      {
        name: 'approvals-new',
        path: 'new',
        // Optional: the sidebar's primary action takes its title and icon, and the menu does not list it again.
        navigation: {
          title: 'center.start.action',
          icon: Plus,
          visibility: 'optional',
        },
        componentLoader: () => import('./pages/center/start.js'),
      },
      {
        name: 'approvals-new-form',
        path: 'new/:key',
        componentLoader: () => import('./pages/center/start-form.js'),
      },
      {
        // Inside the center, after the fixed segments, so its sidebar stays while a document shows.
        name: 'approvals-document',
        path: ':id',
        componentLoader: () => import('./pages/center/document.js'),
      },
    ],
  },
]);

export const adminRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      name: 'approvals-admin',
      path: '/approvals',
      parent: SYSTEM_SETTINGS_CATEGORIES.automation,
      auth: 'required',
      authz: pageAccess(SETTINGS_APPROVALS_PAGE_ID),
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
