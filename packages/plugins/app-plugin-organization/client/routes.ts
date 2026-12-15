/**
 * System settings › Organization: a category of its own with two pages, Departments at
 * `/settings/organization/departments` and Members at `/settings/organization/members`. Each opens with its own page
 * access; the data they show needs the `organization` resource's `read`, and without `manage` they are read-only.
 * The route ids in `ORGANIZATION_ROUTES` are a public contract: an application or another plugin replaces a page's
 * component with `routeComponentOverrides` under them, keeping the path, permission and menu entry.
 */
import {
  defineSystemSettingsRoutes,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { Building2Icon, UsersIcon } from 'lucide-react';

import { ORGANIZATION_PAGES } from '../shared/access.js';

export const ORGANIZATION_ROUTES: {
  readonly departments: '@nocobase/app-plugin-organization:departments';
  readonly members: '@nocobase/app-plugin-organization:members';
} = Object.freeze({
  departments: '@nocobase/app-plugin-organization:departments',
  members: '@nocobase/app-plugin-organization:members',
});

/** The pages' paths below `/settings`. */
export const ORGANIZATION_PATHS: {
  readonly departments: '/organization/departments';
  readonly members: '/organization/members';
} = Object.freeze({
  departments: '/organization/departments',
  members: '/organization/members',
});

export const organizationRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      name: 'organization',
      category: true,
      navigation: { title: 'navigation.organization', order: 150 },
      children: [],
    },
    {
      parent: 'organization',
      name: 'departments',
      path: ORGANIZATION_PATHS.departments,
      auth: 'required',
      authz: ORGANIZATION_PAGES.departments,
      navigation: {
        title: 'navigation.departments',
        description: 'departments.description',
        icon: Building2Icon,
        order: 10,
      },
      breadcrumb: { title: 'navigation.departments' },
      componentLoader: () => import('./pages/departments.js'),
    },
    {
      parent: 'organization',
      name: 'members',
      path: ORGANIZATION_PATHS.members,
      auth: 'required',
      authz: ORGANIZATION_PAGES.members,
      navigation: {
        title: 'navigation.members',
        description: 'members.description',
        icon: UsersIcon,
        order: 20,
      },
      breadcrumb: { title: 'navigation.members' },
      componentLoader: () => import('./pages/members.js'),
    },
  ]);
