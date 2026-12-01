import { ClientApplication, toasterToken } from '@nocobase/app-client';
import { userScopeTypesToken } from '@nocobase/app-plugin-users/client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import {
  departmentScopeType,
  leaderScopeType,
} from './lib/user-scope-types.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-template-examples/client';
  private previousDocumentTitle: string | undefined;
  private releaseUserScopeTypes: (() => void)[] = [];

  public override register(): void {
    // What plugins and pages report through useToaster() reaches the Toaster in client/react-providers.ts from here.
    this.app.container.instance(toasterToken, createToaster());
  }

  public override boot(): Promise<void> {
    const configuredTitle = this.app.config.get<unknown>('app.title');
    const title =
      typeof configuredTitle === 'string' && configuredTitle.trim()
        ? configuredTitle.trim()
        : 'NocoBase';
    this.previousDocumentTitle = document.title;
    document.title = title;
    // The user scope example's ways of choosing people (`client/pages/user-scopes/`), offered by every user picker.
    if (this.app.container.has(userScopeTypesToken)) {
      const types = this.app.container.resolve(userScopeTypesToken);
      this.releaseUserScopeTypes = [
        types.add(departmentScopeType),
        types.add(leaderScopeType),
      ];
    }
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    for (const release of this.releaseUserScopeTypes) release();
    this.releaseUserScopeTypes = [];
    if (this.previousDocumentTitle !== undefined) {
      document.title = this.previousDocumentTitle;
    }
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
];

export default serviceProviders;
