// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE; REMOVE IN PHASE 4C WITH app-plugin-notification/server/compat/
import type { ServiceContainer } from '@nocobase/service-provider';
import { notificationExtensionRegistryToken } from '@nocobase/app-plugin-notification';
import { createInAppChannelDefinition } from './definition.js';

export type {
  NotificationChannelDefinition,
  NotificationProviderDefinition,
} from '@nocobase/app-plugin-notification';

/** Keep the message handler available to third-party legacy Providers. */
export function installLegacyMessageHandler(container: ServiceContainer): void {
  if (container.has(notificationExtensionRegistryToken))
    container
      .resolve(notificationExtensionRegistryToken)
      .registerChannel(createInAppChannelDefinition());
}
