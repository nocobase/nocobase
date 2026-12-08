import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import type { AppDriveConfig, NocoBaseDriveDisk } from '@nocobase/drive';
import { FILE_STORAGE_PAGE } from '../shared/storage-access.js';
import {
  describeDisks,
  type CheckResult,
  type DiskDescription,
} from './storage.js';
import { type MiddlewareHandler } from 'hono';
/** The plugin's namespace: the first segment of its routes and the `domain` of its errors. */
export const DOMAIN = 'file';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['File'];

/** Reusable accessDescription for this plugin's API routes. */
export const accessDescription =
  'Requires the `page:file-storage/access` grant; without it the route answers 403 `FILE_STORAGE_ACCESS_REQUIRED`.';

interface LayeredConfig {
  layers?(): {
    readonly defaults: Record<string, unknown>;
    readonly overrides: Record<string, unknown>;
  };
}
/** Resolve a configured disk for a storage check. */
export const selectStorageDisk = (
  app: AppPluginApplication,
  name: string,
): NocoBaseDriveDisk => app.container.resolve(driveManagerToken).use(name);
/** Guard the file storage settings page. */
export const requireStorageAccess: MiddlewareHandler<AuthorizationEnv> = async (
  context,
  next,
) => {
  const allowed = await context.get('authz').can(FILE_STORAGE_PAGE);
  if (!allowed)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'FILE_STORAGE_ACCESS_REQUIRED',
      domain: DOMAIN,
      message: 'File storage access is required.',
    });
  await next();
};
const instanceChecks = new WeakMap<
  AppPluginApplication,
  Map<string, CheckResult>
>();
/** Storage inventory and most recent checks, shared by both routes for the lifetime of the app. */
export function storageRouteState(app: AppPluginApplication): {
  checks: Map<string, CheckResult>;
  disks: () => DiskDescription[];
} {
  const { container } = app;
  let checks = instanceChecks.get(app);
  if (!checks) {
    checks = new Map();
    instanceChecks.set(app, checks);
  }
  const disks = (): DiskDescription[] => {
    const drive = app.config.get<AppDriveConfig>('drive');
    return describeDisks({
      drive,
      layers: (app.config as LayeredConfig).layers?.(),
      rootDir: app.paths.rootDir,
      loaded: loadedDisks(),
    });
  };
  // The disks Drive loaded. Drive is not created at all when the default disk is one it drops, such as an S3 disk
  // without a bucket; then no disk is loaded, and the page still lists every disk with its problems.
  const loadedDisks = (): string[] => {
    if (!container.has(driveManagerToken)) return [];
    try {
      return Object.keys(container.resolve(driveManagerToken).limits);
    } catch {
      return [];
    }
  };

  return { checks, disks };
}

/** Reusable FILE_STORAGE_CHECK for this plugin's API routes. */
export { FILE_STORAGE_CHECK } from '../shared/storage-access.js';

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
