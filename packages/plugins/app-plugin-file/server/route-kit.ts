import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { describeAudit } from '@nocobase/audit';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import type { AppDriveConfig, NocoBaseDriveDisk } from '@nocobase/drive';
import { FILE_STORAGE_READ } from '../shared/storage-access.js';
import type { CheckResult, DiskDescription } from '../shared/storage.js';
import { describeDisks, runCheck, type ConfigProvenance } from './storage.js';
import { type MiddlewareHandler } from 'hono';
/** The plugin's namespace: the first segment of its routes and the `domain` of its errors. */
export const DOMAIN = 'file';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['File'];

/** Reusable accessDescription for this plugin's API routes. */
export const accessDescription =
  'Requires the `resource:fileStorage/read` grant; without it the route answers 403 `FILE_STORAGE_ACCESS_REQUIRED`.';

interface LayeredConfig {
  provenance?(key: string): ConfigProvenance | undefined;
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
const instanceChecks = new WeakMap<
  AppPluginApplication,
  {
    checks: Map<string, CheckResult>;
    running: Map<string, Promise<CheckResult>>;
  }
>();
/** Storage inventory and most recent checks, shared by both routes for the lifetime of the app. */
export function storageRouteState(app: AppPluginApplication): {
  checks: Map<string, CheckResult>;
  disks: () => DiskDescription[];
  /**
   * Checks a disk and remembers the result. A check of a disk that is already being checked on this instance joins
   * it instead of writing a second temporary file, so repeated clicks cannot pile requests up on a slow storage.
   */
  check: (disk: DiskDescription) => Promise<CheckResult>;
} {
  const { container } = app;
  let state = instanceChecks.get(app);
  if (!state) {
    state = { checks: new Map(), running: new Map() };
    instanceChecks.set(app, state);
  }
  const { checks, running } = state;
  const config = app.config as LayeredConfig;
  const disks = (): DiskDescription[] => {
    const drive = app.config.get<AppDriveConfig>('drive');
    return describeDisks({
      drive,
      provenance: config.provenance?.bind(config),
      layers: config.layers?.(),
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

  const check = (disk: DiskDescription): Promise<CheckResult> => {
    const current = running.get(disk.name);
    if (current) return current;
    let cleanup: Promise<void> | undefined;
    const started = runCheck({
      disk,
      // Resolved only for a complete disk, so an incomplete one answers CONFIG_INCOMPLETE even when Drive cannot be
      // created.
      drive: { use: (name) => selectStorageDisk(app, name) },
      log: (message, failure) => warnFile(app, message, { ...failure }),
      track: (pending) => {
        cleanup = pending;
      },
    }).then((result) => {
      checks.set(disk.name, result);
      return result;
    });
    running.set(disk.name, started);
    // The disk stays busy until a write that outlived its timeout has finished and been cleaned up: a check asked for
    // meanwhile answers with this result instead of writing next to a write that is still landing.
    void started
      .then(
        () => cleanup,
        () => cleanup,
      )
      .finally(() => {
        if (running.get(disk.name) === started) running.delete(disk.name);
      });
    return started;
  };

  return { checks, disks, check };
}

/**
 * Logs a warning through the application's `file` logger, resolved when there is something to log so a route that
 * never fails never touches the logging service; the console when the application has none.
 */
export function warnFile(
  app: Pick<AppPluginApplication, 'container'>,
  message: string,
  details: Record<string, unknown>,
): void {
  if (app.container.has(loggingToken))
    app.container
      .resolve(loggingToken)
      .getLogger('file')
      .warn(details, message);
  else console.warn(message, details);
}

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

/** Management responses describe the server's storage; no browser or proxy may keep a copy. */
export const noStore: MiddlewareHandler = async (context, next) => {
  await next();
  context.header('Cache-Control', 'private, no-store');
};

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
