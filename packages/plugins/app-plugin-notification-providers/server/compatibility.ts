// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE; REMOVE IN PHASE 4C WITH app-plugin-notification/server/compat/
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  notificationExtensionRegistryToken,
  NotificationRegistry as LegacyRegistry,
  type NotificationExtensionRegistry,
} from '@nocobase/app-plugin-notification';
import type { NotificationChannelRegistry } from '@nocobase/notification';
import { createEmailChannelDefinition } from './email/channel.js';
import { createImChannelDefinition } from './im/channel.js';

export type {
  NotificationChannelDefinition,
  NotificationProviderDefinition,
  NotificationExtensionRegistry,
} from '@nocobase/app-plugin-notification';

export function legacyRegistry(
  container: ServiceContainer,
): NotificationExtensionRegistry | undefined {
  return container.has(notificationExtensionRegistryToken)
    ? container.resolve(notificationExtensionRegistryToken)
    : undefined;
}

/** Keep message handlers available to third-party legacy Providers. */
export function installLegacyMessageHandlers(
  registry: NotificationChannelRegistry,
  legacy?: NotificationExtensionRegistry,
): void {
  const handlers =
    legacy ?? (registry instanceof LegacyRegistry ? registry : undefined);
  if (!handlers) return;
  handlers
    .registerChannel(createEmailChannelDefinition())
    .registerChannel(createImChannelDefinition());
}
