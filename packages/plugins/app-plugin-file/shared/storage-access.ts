import {
  actionAccess,
  pageAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';
export const FILE_STORAGE_PAGE_ID = 'settings.fileStorage';
export const FILE_STORAGE_SETTINGS_ID = 'fileStorage';
export const FILE_STORAGE_PAGE: AccessCheck<'page'> =
  pageAccess(FILE_STORAGE_PAGE_ID);
export const FILE_STORAGE_READ: AccessCheck<'resource'> = actionAccess(
  FILE_STORAGE_SETTINGS_ID,
  'read',
);
export const FILE_STORAGE_CHECK: AccessCheck<'resource'> = actionAccess(
  FILE_STORAGE_SETTINGS_ID,
  'check',
);
/** Adding, changing, restoring and deleting disks, and choosing the default disk. */
export const FILE_STORAGE_CONFIGURE: AccessCheck<'resource'> = actionAccess(
  FILE_STORAGE_SETTINGS_ID,
  'configure',
);
