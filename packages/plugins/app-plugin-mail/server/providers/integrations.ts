import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  mailIntegrationDefinitions,
  resolveIntegrationsRegistry,
} from '../integrations.js';

/**
 * Registers Gmail, Microsoft 365 and IMAP/SMTP services as integrations when the application has the Integrations
 * plugin, so they are set up under System settings › Integrations on the Google, Microsoft and IMAP / SMTP cards.
 * Without it Mail reads `mail.providers` from the configuration files as before.
 */
export class MailIntegrationsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-mail/integrations';

  public override boot(): Promise<void> {
    const registry = resolveIntegrationsRegistry(this.app.container);
    if (registry)
      for (const definition of mailIntegrationDefinitions(
        this.app,
        this.app.container,
      ))
        registry.register(definition);
    return Promise.resolve();
  }
}
