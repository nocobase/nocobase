import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { FolderSyncIcon } from 'lucide-react';

import { USER_SYNC_PAGE } from '../shared/access.js';
import { USER_SYNC_NAMESPACE } from './namespace.js';

const drawer = (title: string) =>
  ({ kind: 'drawer', title, namespace: USER_SYNC_NAMESPACE }) as const;

/** System settings › Accounts › User sync (`/settings/user-sync`), with the tabs Sources and History. */
export const userSyncRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      // After Authentication (300) and before API keys (400).
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'userSync',
      path: '/user-sync',
      auth: 'required',
      authz: USER_SYNC_PAGE,
      navigation: {
        title: 'title',
        description: 'description',
        icon: FolderSyncIcon,
        order: 350,
      },
      breadcrumb: { title: 'title' },
      componentLoader: () => import('./pages/index.js'),
      children: [
        {
          name: 'sources',
          path: 'sources',
          authz: USER_SYNC_PAGE,
          componentLoader: () => import('./pages/sources/index.js'),
          children: [
            {
              name: 'sourceCreate',
              path: 'new',
              authz: USER_SYNC_PAGE,
              presentation: drawer('form.addTitle'),
              componentLoader: () => import('./pages/sources/source-form.js'),
            },
            {
              name: 'sourceEdit',
              path: ':sourceId',
              authz: USER_SYNC_PAGE,
              presentation: drawer('form.editTitle'),
              componentLoader: () => import('./pages/sources/source-form.js'),
            },
            {
              name: 'sync',
              path: ':sourceId/sync',
              authz: USER_SYNC_PAGE,
              breadcrumb: { title: 'sync.title' },
              presentation: { kind: 'child-page' },
              componentLoader: () => import('./pages/sources/sync.js'),
            },
          ],
        },
        {
          name: 'records',
          path: 'records',
          authz: USER_SYNC_PAGE,
          componentLoader: () => import('./pages/records/index.js'),
          children: [
            {
              name: 'record',
              path: ':runId',
              authz: USER_SYNC_PAGE,
              presentation: drawer('record.title'),
              componentLoader: () => import('./pages/records/record.js'),
            },
          ],
        },
      ],
    },
  ]);
