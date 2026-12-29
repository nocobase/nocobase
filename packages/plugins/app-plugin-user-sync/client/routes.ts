import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { FolderSyncIcon } from 'lucide-react';

import { USER_SYNC_PAGE } from '../shared/access.js';
import { USER_SYNC_NAMESPACE } from './namespace.js';

/** System settings › Accounts › User sync (`/settings/user-sync/sources`). */
export const userSyncRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      // After Authentication (300) and before API keys (400).
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'sources',
      path: '/user-sync/sources',
      auth: 'required',
      authz: USER_SYNC_PAGE,
      navigation: {
        title: 'title',
        description: 'description',
        icon: FolderSyncIcon,
        order: 350,
      },
      breadcrumb: { title: 'title' },
      componentLoader: () => import('./pages/sources/index.js'),
      children: [
        {
          name: 'sourceCreate',
          path: 'new',
          authz: USER_SYNC_PAGE,
          presentation: {
            kind: 'drawer',
            title: 'form.addTitle',
            namespace: USER_SYNC_NAMESPACE,
          },
          componentLoader: () => import('./pages/sources/source-form.js'),
        },
        {
          name: 'sourceEdit',
          path: ':sourceId',
          authz: USER_SYNC_PAGE,
          presentation: {
            kind: 'drawer',
            title: 'form.editTitle',
            namespace: USER_SYNC_NAMESPACE,
          },
          componentLoader: () => import('./pages/sources/source-form.js'),
        },
      ],
    },
  ]);
