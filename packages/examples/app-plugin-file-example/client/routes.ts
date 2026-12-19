import { FolderOpen } from 'lucide-react';
import {
  defineAppRoutes,
  pageAccess,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'file-repository',
      navigation: { title: 'navGroup', icon: FolderOpen },
      breadcrumb: { title: 'navGroup' },
      children: [
        {
          name: 'file-repository-attachments',
          path: '/file-repository',
          auth: 'required',
          navigation: { title: 'navAttachments' },
          breadcrumb: { title: 'navAttachments' },
          authz: pageAccess('file-repository-attachments'),
          componentLoader: () => import('./pages/attachments.js'),
        },
        {
          name: 'file-repository-profile-avatars',
          path: '/file-repository/profile-avatars',
          auth: 'required',
          navigation: { title: 'navProfiles' },
          breadcrumb: { title: 'navProfiles' },
          authz: pageAccess('file-repository-profile-avatars'),
          componentLoader: () => import('./pages/profile-avatars.js'),
        },
        {
          name: 'file-repository-order-attachments',
          path: '/file-repository/order-attachments',
          auth: 'required',
          navigation: { title: 'navOrders' },
          breadcrumb: { title: 'navOrders' },
          authz: pageAccess('file-repository-order-attachments'),
          componentLoader: () => import('./pages/order-attachments.js'),
        },
      ],
    },
  ]),
];
export default routes;
