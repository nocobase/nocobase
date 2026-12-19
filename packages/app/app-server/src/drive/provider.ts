import {
  createDriveManager,
  prepareDriveStorage,
  type AppDriveConfig,
} from '@nocobase/drive';
import { ServiceProvider } from '@nocobase/service-provider';

import type { AppPluginApplication } from '../plugins/index.js';
import { resolveAppDriveConfig } from './config.js';
import { driveManagerToken } from './token.js';

export class DriveProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-server/drive';

  private drive?: AppDriveConfig;

  public override register(): void {
    // Registration precedes store attachment. Capture the effective disks at boot or first use.
    this.app.container.singleton(driveManagerToken, () =>
      createDriveManager(this.getDriveConfig()),
    );
  }

  public override async boot(): Promise<void> {
    await prepareDriveStorage(this.getDriveConfig());
  }

  private getDriveConfig(): AppDriveConfig {
    return (this.drive ??= resolveAppDriveConfig(
      this.app.config,
      this.app.paths,
    )!);
  }
}
