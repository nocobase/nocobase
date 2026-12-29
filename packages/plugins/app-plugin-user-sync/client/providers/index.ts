import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { createRunWatcher, runWatcherToken } from '../lib/run-watcher.js';
import {
  clientUserSyncSourceTypesToken,
  createClientSourceTypeRegistry,
} from '../source-types.js';

export class UserSyncServiceProvider extends ServiceProvider<{
  container: ServiceContainer;
}> {
  public readonly name: string = '@nocobase/app-plugin-user-sync';
  private readonly watcher = createRunWatcher();

  public override register(): void {
    this.app.container.singleton(
      clientUserSyncSourceTypesToken,
      createClientSourceTypeRegistry,
    );
    this.app.container.singleton(runWatcherToken, () => this.watcher);
  }

  public override shutdown(): Promise<void> {
    this.watcher.stop();
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  UserSyncServiceProvider,
];

export default serviceProviders;
