import {
  actionAccess,
  pageAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';

/** Page access of System settings › User sync. */
export const USER_SYNC_PAGE_ID = 'settings.userSync';
export const USER_SYNC_PAGE: AccessCheck<'page'> =
  pageAccess(USER_SYNC_PAGE_ID);

/** The authorization resource of everything user sync does; its only action is `manage`. */
export const USER_SYNC_RESOURCE = 'userSync';
export const USER_SYNC_MANAGE: AccessCheck<'resource'> = actionAccess(
  USER_SYNC_RESOURCE,
  'manage',
);
