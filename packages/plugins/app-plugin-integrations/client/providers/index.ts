import type { ClientApplication } from '@nocobase/app-client';
import type {
  ClientServiceProviderConstructor,
  ClientServiceProviderContext,
} from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import type { ConnectionsClientOptions } from '../options.js';
import {
  connectionFormsToken,
  connectionsPageToken,
  connectionTabsToken,
  DefaultConnectionFormRegistry,
  DefaultConnectionsPageRegistry,
  DefaultConnectionTabRegistry,
} from '../registry.js';

export class ConnectionFormsProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-connections/client';
  private readonly forms: ConnectionsClientOptions['forms'];

  public constructor(
    app: ClientApplication,
    context: ClientServiceProviderContext<ConnectionsClientOptions | undefined>,
  ) {
    super(app);
    this.forms = context.options?.forms;
  }

  public override register(): void {
    this.app.container.singleton(connectionFormsToken, () => {
      const registry = new DefaultConnectionFormRegistry();
      for (const form of this.forms ?? []) registry.register(form);
      return registry;
    });
    this.app.container.singleton(
      connectionTabsToken,
      () => new DefaultConnectionTabRegistry(),
    );
    this.app.container.singleton(
      connectionsPageToken,
      () => new DefaultConnectionsPageRegistry(),
    );
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor<
  ConnectionsClientOptions | undefined
>[] = [ConnectionFormsProvider];

export default serviceProviders;
