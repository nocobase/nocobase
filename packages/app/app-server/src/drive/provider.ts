import {
  createDriveDriverRegistry,
  createDriveManager,
  prepareDriveStorage,
  type AppDriveConfig,
} from '@nocobase/drive';
import { ServiceProvider } from '@nocobase/service-provider';

import { loggingToken } from '../logging/token.js';
import type { AppPluginApplication } from '../plugins/index.js';
import { resolveAppDriveConfig } from './config.js';
import { driveDriversToken, driveManagerToken } from './token.js';

/** How long reading a file waits for the reload that may bring its disk; the reload itself goes on. */
const RELOAD_WAIT_MS = 10_000;

/**
 * Provides one Drive manager for the application's lifetime and applies `drive` changes to it as they arrive, whichever
 * instance or file they come from. Consumers ask the manager for a disk on each use rather than keeping one.
 */
export class DriveProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-server/drive';

  private drive?: AppDriveConfig;
  private unsubscribe?: () => void;

  public override register(): void {
    this.app.container.instance(driveDriversToken, createDriveDriverRegistry());
    // Registration precedes store attachment. Capture the effective disks at boot or first use.
    this.app.container.singleton(driveManagerToken, (container) =>
      createDriveManager((this.drive ??= this.resolveConfig()), {
        // The container keeps a failed service for good, which no later change of the default disk could repair.
        allowUnavailableDefault: true,
        drivers: container.resolve(driveDriversToken),
        reload: () => this.reload(),
      }),
    );
  }

  public override async boot(): Promise<void> {
    this.unsubscribe ??= this.app.config.subscribe('drive', () => this.apply());
    await this.apply();
  }

  public override shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    return Promise.resolve();
  }

  private async apply(): Promise<void> {
    this.drive = this.resolveConfig();
    this.app.container.resolveIfCreated(driveManagerToken)?.update(this.drive);
    await prepareDriveStorage(this.drive);
  }

  private resolveConfig(): AppDriveConfig {
    return resolveAppDriveConfig(this.app.config, this.app.paths)!;
  }

  /** A failed or slow reload leaves the disks as they are, and the read that asked for it reports the unknown disk. */
  private async reload(): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.app.config.reload(),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('The configuration reload timed out.')),
            RELOAD_WAIT_MS,
          );
        }),
      ]);
    } catch (error) {
      const { container } = this.app;
      if (container.has(loggingToken))
        container
          .resolve(loggingToken)
          .getLogger('drive')
          .warn(
            { err: error },
            'Could not reload the configuration to find the disk of a stored file.',
          );
    } finally {
      clearTimeout(timer);
    }
  }
}
