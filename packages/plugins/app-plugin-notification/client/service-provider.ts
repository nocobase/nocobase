import { apiClientToken, ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  createNotificationChannelTypeRegistry,
  createNotificationPreferenceSectionRegistry,
  notificationChannelTypesToken,
  notificationPreferenceSectionsToken,
} from './extensions.js';
import { registerNotificationConfigForms } from './config/register.js';
import { configureNotificationClient } from './runtime.js';

export class NotificationServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-notification/client';

  private unregisterForms: (() => void) | undefined;

  public override register(): void {
    // Channel plugins register their type display and personal sections into these in their own `boot()`.
    this.app.container.singleton(notificationChannelTypesToken, () =>
      createNotificationChannelTypeRegistry(),
    );
    this.app.container.singleton(notificationPreferenceSectionsToken, () =>
      createNotificationPreferenceSectionRegistry(),
    );
  }

  public override boot(): Promise<void> {
    configureNotificationClient(this.app.container.resolve(apiClientToken));
    // The `notification` section of Application configuration, when that plugin is installed.
    this.unregisterForms = registerNotificationConfigForms(this.app.container);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregisterForms?.();
    this.unregisterForms = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  NotificationServiceProvider,
];

export default serviceProviders;
