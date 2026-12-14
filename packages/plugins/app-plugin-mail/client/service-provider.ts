import { apiClientToken, ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { MailExtensions, mailExtensionsToken } from './extensions.js';
import { registerMailConfigForms } from './features/config/register.js';
import { mailClientToken } from './runtime.js';
import { MailClient } from './mail-client.js';

export class MailClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-mail/client';

  private unregisterForms: (() => void) | undefined;

  public override register(): void {
    this.app.container.singleton(
      mailClientToken,
      () => new MailClient(this.app.container.resolve(apiClientToken)),
    );
    // Registered here so every other provider's `boot()` can add to it before the first page renders.
    this.app.container.singleton(
      mailExtensionsToken,
      () => new MailExtensions(),
    );
  }

  /** The `mail` section of Application configuration, when that plugin is installed. */
  public override boot(): Promise<void> {
    this.unregisterForms = registerMailConfigForms(this.app.container);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregisterForms?.();
    this.unregisterForms = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  MailClientServiceProvider,
];

export default serviceProviders;
