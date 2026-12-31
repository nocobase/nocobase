import { ClipboardList, Database, Inbox, Stamp } from 'lucide-react';
import {
  defineAppRoutes,
  pageAccess,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'officeFlowsExample',
      navigation: { title: 'navigation.group', icon: Stamp },
      breadcrumb: { title: 'navigation.group' },
      children: [
        {
          name: 'officeFlowsDataRequests',
          path: '/office-flows/data-requests',
          auth: 'required',
          authz: pageAccess('officeFlowsDataRequests'),
          navigation: { title: 'navigation.dataRequests', icon: Database },
          breadcrumb: { title: 'navigation.dataRequests' },
          componentLoader: () => import('./pages/data-requests.js'),
        },
        {
          name: 'officeFlowsIncoming',
          path: '/office-flows/incoming',
          auth: 'required',
          authz: pageAccess('officeFlowsIncoming'),
          navigation: { title: 'navigation.incoming', icon: Inbox },
          breadcrumb: { title: 'navigation.incoming' },
          componentLoader: () => import('./pages/incoming.js'),
        },
        {
          name: 'officeFlowsTasks',
          path: '/office-flows/tasks',
          auth: 'required',
          authz: pageAccess('officeFlowsTasks'),
          navigation: { title: 'navigation.tasks', icon: ClipboardList },
          breadcrumb: { title: 'navigation.tasks' },
          componentLoader: () => import('./pages/tasks.js'),
        },
      ],
    },
  ]),
];

export default routes;
