import { ShieldCheck } from 'lucide-react';
import {
  defineAppRoutes,
  pageAccess,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'authorization-example',
      auth: 'required',
      navigation: { title: 'title', icon: ShieldCheck },
      children: [
        {
          name: 'authorization-example-overview',
          path: '/authorization-example',
          authz: 'skip',
          navigation: { title: 'overview' },
          componentLoader: () => import('./pages/overview-page.js'),
        },
        {
          name: 'authorization-example-projects',
          path: '/authorization-example/projects',
          authz: pageAccess('example.sales.projects'),
          navigation: { title: 'sales.projects' },
          componentLoader: () => import('./pages/projects-page.js'),
        },
        {
          name: 'authorization-example-quotes',
          path: '/authorization-example/quotes',
          authz: pageAccess('example.sales.quotes'),
          navigation: { title: 'sales.quotes' },
          componentLoader: () => import('./pages/quotes-page.js'),
        },
        {
          name: 'authorization-example-orders',
          path: '/authorization-example/orders',
          authz: pageAccess('example.sales.orders'),
          navigation: { title: 'sales.orders' },
          componentLoader: () => import('./pages/orders-page.js'),
        },
      ],
    },
  ]),
];
export default routes;
