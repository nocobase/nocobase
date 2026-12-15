import {
  actionAccess,
  pageAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

export const ORGANIZATION_NAMESPACE = '@nocobase/app-plugin-organization';
/** The authorization resource of departments and members, and the former settings item it replaces. */
export const ORGANIZATION_SETTINGS = 'organization';
export const ORGANIZATION_SETTING_ACTIONS = ['read', 'manage'] as const;

export type OrganizationAction = (typeof ORGANIZATION_SETTING_ACTIONS)[number];

/** Page access of the two settings pages. Each opens its page only; reading and changing data need the actions below. */
export const ORGANIZATION_PAGES: Readonly<
  Record<'departments' | 'members', AccessCheck<'page'>>
> = Object.freeze({
  departments: pageAccess('settings.organization.departments'),
  members: pageAccess('settings.organization.members'),
});

/** The grants the API checks, which the settings pages check too: `read` shows the data, `manage` enables changes. */
export const ORGANIZATION_ACCESS: Readonly<
  Record<OrganizationAction, AccessCheck<'resource'>>
> = Object.freeze({
  read: actionAccess(ORGANIZATION_SETTINGS, 'read'),
  manage: actionAccess(ORGANIZATION_SETTINGS, 'manage'),
});
