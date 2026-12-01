import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  roleScopeType,
  specificUsersScopeType,
} from './user-scopes/built-in.js';
import {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from './user-scopes/registry.js';

export class UsersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-users/client';

  public override register(): void {
    // Registered here so every other provider's `boot()` can add its own condition types before the first page renders.
    this.app.container.singleton(userScopeTypesToken, () => {
      const registry = new UserScopeTypeRegistry();
      registry.add(specificUsersScopeType);
      registry.add(roleScopeType);
      return registry;
    });
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  UsersClientServiceProvider,
];

export default serviceProviders;
