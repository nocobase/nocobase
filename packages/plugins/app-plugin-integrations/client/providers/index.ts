import type { ClientApplication } from '@nocobase/app-client';
import type {
  ClientServiceProviderConstructor,
  ClientServiceProviderContext,
} from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import type { IntegrationsClientOptions } from '../options.js';
import {
  integrationFormsToken,
  integrationsPageToken,
  integrationTabsToken,
  DefaultIntegrationFormRegistry,
  DefaultIntegrationsPageRegistry,
  DefaultIntegrationTabRegistry,
} from '../registry.js';

export class IntegrationsClientProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-integrations/client';
  private readonly forms: IntegrationsClientOptions['forms'];

  public constructor(
    app: ClientApplication,
    context: ClientServiceProviderContext<
      IntegrationsClientOptions | undefined
    >,
  ) {
    super(app);
    this.forms = context.options?.forms;
  }

  public override register(): void {
    this.app.container.singleton(integrationFormsToken, () => {
      const registry = new DefaultIntegrationFormRegistry();
      for (const form of this.forms ?? []) registry.register(form);
      return registry;
    });
    this.app.container.singleton(
      integrationTabsToken,
      () => new DefaultIntegrationTabRegistry(),
    );
    this.app.container.singleton(
      integrationsPageToken,
      () => new DefaultIntegrationsPageRegistry(),
    );
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor<
  IntegrationsClientOptions | undefined
>[] = [IntegrationsClientProvider];

export default serviceProviders;
