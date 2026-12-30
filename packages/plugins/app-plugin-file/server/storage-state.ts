import { isDeepStrictEqual } from 'node:util';

import {
  driveDriversToken,
  driveManagerToken,
} from '@nocobase/app-server/drive';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createDriveDriverRegistry,
  type AppDriveConfig,
  type DriveDriverRegistry,
  type NocoBaseDriveDisk,
} from '@nocobase/drive';

import type {
  CheckResult,
  DiskDescription,
  FileStorageView,
} from '../shared/storage.js';
import type { RequestText } from './request-text.js';
import {
  describeDisks,
  runCheck,
  type ConfigProvenance,
  type RunCheckInput,
} from './storage.js';
import { serverFileRepositoryManagerToken } from './token.js';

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

/** The kinds of storage the application's disks can use. */
export const diskDrivers = (
  app: Pick<AppPluginApplication, 'container'>,
): DriveDriverRegistry =>
  app.container.has(driveDriversToken)
    ? app.container.resolve(driveDriversToken)
    : createDriveDriverRegistry();

/** The latest check of each disk, forgotten as soon as the disk's settings are no longer the ones it checked. */
export class DiskChecks extends Map<string, CheckResult> {
  private readonly checked = new Map<string, unknown>();

  constructor(private readonly definitionOf: (name: string) => unknown) {
    super();
  }

  /** Keeps a result with the settings it was made with, which may have changed while it ran. */
  remember(name: string, result: CheckResult, definition: unknown): void {
    this.checked.set(name, definition);
    this.set(name, result);
  }

  // Another instance, a configuration file or the command line may have changed the disk, so every read compares.
  override get(name: string): CheckResult | undefined {
    const result = super.get(name);
    if (!result) return undefined;
    if (isDeepStrictEqual(this.checked.get(name), this.definitionOf(name)))
      return result;
    this.delete(name);
    return undefined;
  }

  override delete(name: string): boolean {
    this.checked.delete(name);
    return super.delete(name);
  }
}

interface RunningCheck {
  readonly definition: unknown;
  readonly result: Promise<CheckResult>;
}

const instanceChecks = new WeakMap<
  AppPluginApplication,
  { checks: DiskChecks; running: Map<string, RunningCheck> }
>();

/** The settings Drive uses for a disk now. */
export function diskDefinition(
  app: Pick<AppPluginApplication, 'config'>,
  name: string,
): unknown {
  const disks = app.config.get<AppDriveConfig>('drive')?.disks ?? {};
  return Object.hasOwn(disks, name) ? disks[name] : undefined;
}

/** Storage inventory and most recent checks, shared by every route for the lifetime of the app. */
export function storageRouteState(app: AppPluginApplication): {
  /** The latest check of each disk as it is configured now. */
  checks: DiskChecks;
  disks: (text?: RequestText) => DiskDescription[];
  /**
   * Checks a disk and remembers the result. A check of a disk that is already being checked on this instance joins
   * it instead of writing a second temporary file, so repeated clicks cannot pile requests up on a slow storage.
   */
  check: (disk: DiskDescription) => Promise<CheckResult>;
} {
  const { container } = app;
  let state = instanceChecks.get(app);
  if (!state) {
    state = {
      checks: new DiskChecks((name) => diskDefinition(app, name)),
      running: new Map(),
    };
    instanceChecks.set(app, state);
  }
  const { checks, running } = state;
  const config = app.config as LayeredConfig;
  const disks = (text?: RequestText): DiskDescription[] => {
    const drive = app.config.get<AppDriveConfig>('drive');
    return describeDisks({
      drive,
      provenance: config.provenance?.bind(config),
      layers: config.layers?.(),
      rootDir: app.paths.rootDir,
      loaded: loadedDisks(),
      drivers: diskDrivers(app),
      text,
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
    const definition = diskDefinition(app, disk.name);
    const current = running.get(disk.name);
    // A check of settings that have changed since says nothing about the disk as it is now.
    if (current && isDeepStrictEqual(current.definition, definition))
      return current.result;
    let cleanup: Promise<void> | undefined;
    const started = runCheck({
      disk,
      // Resolved only for a complete disk, so an incomplete one answers CONFIG_INCOMPLETE even when Drive cannot be
      // created.
      drive: { use: (name) => selectStorageDisk(app, name) },
      log: logFailure(app),
      track: (pending) => {
        cleanup = pending;
      },
    }).then((result) => {
      checks.remember(disk.name, result, definition);
      return result;
    });
    running.set(disk.name, { definition, result: started });
    // The disk stays busy until a write that outlived its timeout has finished and been cleaned up: a check asked for
    // meanwhile answers with this result instead of writing next to a write that is still landing.
    void started
      .then(
        () => cleanup,
        () => cleanup,
      )
      .finally(() => {
        if (running.get(disk.name)?.result === started)
          running.delete(disk.name);
      });
    return started;
  };

  return { checks, disks, check };
}

/** Logs a failed check step, by its fixed codes only. */
export function logFailure(
  app: Pick<AppPluginApplication, 'container'>,
): NonNullable<RunCheckInput['log']> {
  return (message, failure) => warnFile(app, message, { ...failure });
}

/**
 * Every declared feature with its files counted per disk: one grouped aggregate each, in parallel. A feature whose
 * count fails has no figures and leaves the rest.
 */
export async function countUsages(
  app: AppPluginApplication,
): Promise<FileStorageView['usages']> {
  if (!app.container.has(serverFileRepositoryManagerToken)) return [];
  const manager = app.container.resolve(serverFileRepositoryManagerToken);
  return Promise.all(
    manager.describeUsages().map(async (usage) => {
      try {
        const stats = await manager.usageStats({
          collection: usage.collection,
          connection: usage.connection ?? undefined,
          disk: usage.disk,
        });
        return { ...usage, stats };
      } catch (error) {
        warnFile(
          app,
          `File storage could not count the files of "${usage.id}".`,
          { err: error, usage: usage.id },
        );
        return { ...usage, stats: null };
      }
    }),
  );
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
