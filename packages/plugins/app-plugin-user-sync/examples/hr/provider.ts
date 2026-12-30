import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { HR_NAMESPACE, hrSource } from './hr-source.js';

/** Registers the source when the application starts and removes it when it stops. */
export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = HR_NAMESPACE;
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
