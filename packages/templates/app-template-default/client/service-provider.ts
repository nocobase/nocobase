import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  authenticatorPlaceholdersToken,
  passkeyPlaceholder,
} from '@nocobase/app-plugin-authentication/client';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-template-default/client';
  private previousDocumentTitle: string | undefined;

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
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    if (this.previousDocumentTitle !== undefined) {
      document.title = this.previousDocumentTitle;
    }
    return Promise.resolve();
  }
}

/**
 * Offers the authenticator types of preinstalled plugins that are not registered, with the command that registers them,
 * on System settings › Authentication. Once a plugin is registered, its settings take the place of its placeholder.
 */
export class AuthenticatorPlaceholdersProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string =
    '@nocobase/app-template-default/authenticator-placeholders';
  private remove: (() => void) | undefined;

  public override boot(): Promise<void> {
    this.remove = this.app.container
      .resolve(authenticatorPlaceholdersToken)
      .register(passkeyPlaceholder);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.remove?.();
    this.remove = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  AuthenticatorPlaceholdersProvider,
];

export default serviceProviders;
