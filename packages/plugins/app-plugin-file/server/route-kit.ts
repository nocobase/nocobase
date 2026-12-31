import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { describeAudit } from '@nocobase/audit';
import { ApiError } from '@nocobase/app-server/router';
import {
  FILE_STORAGE_CONFIGURE,
  FILE_STORAGE_READ,
} from '../shared/storage-access.js';
import { DOMAIN } from './namespace.js';
import { type MiddlewareHandler } from 'hono';
/** The plugin's namespace: the first segment of its routes and the `domain` of its errors. */
export { DOMAIN } from './namespace.js';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['File'];

/** Reusable accessDescription for this plugin's API routes. */
export const accessDescription =
  'Requires the `resource:fileStorage/read` grant; without it the route answers 403 `FILE_STORAGE_ACCESS_REQUIRED`.';

/** Guard reads of file storage settings. */
export const requireStorageAccess: MiddlewareHandler<AuthorizationEnv> = async (
  context,
  next,
) => {
  const allowed = await context.get('authz').can(FILE_STORAGE_READ);
  if (!allowed)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'FILE_STORAGE_ACCESS_REQUIRED',
      domain: DOMAIN,
      message: 'File storage access is required.',
    });
  await next();
};
/** Guard changes of file storage settings. */
export const requireStorageConfigure: MiddlewareHandler<
  AuthorizationEnv
> = async (context, next) => {
  const allowed = await context.get('authz').can(FILE_STORAGE_CONFIGURE);
  if (!allowed)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'FILE_STORAGE_CONFIGURE_REQUIRED',
      domain: DOMAIN,
      message: 'Permission to configure file storage is required.',
    });
  await next();
};

/** Reusable description of the grant every change requires. */
export const configureAccess: string =
  'Requires the `resource:fileStorage/configure` grant, else 403 `FILE_STORAGE_CONFIGURE_REQUIRED`.';

/** Marks a disk check in the audit log, with the disk it checked as its target. */
export const checkDiskAudit: MiddlewareHandler = describeAudit({
  action: 'file:checkDisk',
  resource: 'file',
  operationName: {
    ns: '@nocobase/app-plugin-file',
    key: 'audit.operations.checkDisk',
    defaultValue: 'Check a disk',
  },
  target: (context) => ({
    collection: 'drive.disks',
    key: context.req.param('disk'),
  }),
  captureBody: false,
});

/** Marks a check of settings that are not saved yet. The body is left out, since it may carry credentials. */
export const checkSettingsAudit: MiddlewareHandler = describeAudit({
  action: 'file:checkDisk',
  resource: 'file',
  operationName: {
    ns: '@nocobase/app-plugin-file',
    key: 'audit.operations.checkDisk',
    defaultValue: 'Check a disk',
  },
  captureBody: false,
});

/** Management responses describe the server's storage; no browser or proxy may keep a copy. */
export const noStore: MiddlewareHandler = async (context, next) => {
  await next();
  context.header('Cache-Control', 'private, no-store');
};

/** Reusable FILE_STORAGE_CHECK for this plugin's API routes. */
export {
  FILE_STORAGE_CHECK,
  FILE_STORAGE_CONFIGURE,
} from '../shared/storage-access.js';

/** Reusable FileStorageSchema for this plugin's API routes. */
export { FileStorageSchema } from './storage-schemas.js';

/** Reusable serverFileRepositoryManagerToken for this plugin's API routes. */
export { serverFileRepositoryManagerToken } from './token.js';

/** Reusable defaultDiskOf for this plugin's API routes. */
export { defaultDiskOf } from './usages.js';

/** Reusable runCheck for this plugin's API routes. */
export { runCheck } from './storage.js';

/** Reusable CheckResultSchema for this plugin's API routes. */
export { CheckResultSchema } from './storage-schemas.js';

/** Reusable DiskParams for this plugin's API routes. */
export { DiskParams } from './storage-schemas.js';

/** Reusable state and settings operations for this plugin's API routes. */
export {
  countUsages,
  selectStorageDisk,
  storageRouteState,
  warnFile,
} from './storage-state.js';
export {
  actorOf,
  checkDiskSettings,
  createDisk,
  deleteDisk,
  describeManagement,
  fileStorageErrorHandler,
  setDefaultDisk,
  updateDisk,
} from './disk-settings.js';
export {
  CheckDiskSettingsInput,
  CreateDiskInput,
  DeleteDiskQuery,
  DiskChangeSchema,
  SetDefaultDiskInput,
  UpdateDiskInput,
} from './storage-schemas.js';

/** Reusable translation of drivers' texts for this plugin's API routes. */
export { requestText } from './request-text.js';
