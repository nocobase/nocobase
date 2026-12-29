import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import {
  clientUserSyncSourceTypesToken,
  createClientSourceTypeRegistry,
} from '../source-types.js';

export class UserSyncServiceProvider extends ServiceProvider<{
  container: ServiceContainer;
}> {
  public readonly name: string = '@nocobase/app-plugin-user-sync';
  public override register(): void {
    this.app.container.singleton(
      clientUserSyncSourceTypesToken,
      createClientSourceTypeRegistry,
    );
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  UserSyncServiceProvider,
];

export default serviceProviders;
