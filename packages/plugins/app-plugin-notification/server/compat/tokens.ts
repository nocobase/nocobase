// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { NotificationExtensionRegistry } from './channel-registry.js';
import type { DeliveryService as NotificationService } from './legacy-service.js';
import * as core from '@nocobase/notification';

/** @deprecated Use notificationServiceToken from @nocobase/notification. Removed in phase 4. */
export const notificationServiceToken: ServiceToken<NotificationService> =
  createServiceToken<NotificationService>(
    '@nocobase/app-plugin-notification/service',
  );

/** @deprecated Use NotificationService.channels from @nocobase/notification. Removed in phase 4. */
export const notificationExtensionRegistryToken: ServiceToken<NotificationExtensionRegistry> =
  createServiceToken<NotificationExtensionRegistry>(
    '@nocobase/app-plugin-notification/extension-registry',
  );

/**
 * Where `notify()` reads each person's language. The users plugin provides it; without it everyone receives the
 * application's default language.
 */
/** @deprecated Use notificationLocaleResolverToken from @nocobase/notification. Removed in phase 4. */
export const notificationUserLocalesToken: ServiceToken<NotificationUserLocales> =
  createServiceToken<NotificationUserLocales>(
    '@nocobase/app-plugin-notification/user-locales',
  );

import type { LegacyTemplateRegistryAdapter as NotificationTemplateRegistry } from './template-registry.js';
/** @deprecated Use NotificationService.templates from @nocobase/notification. Removed in phase 4. */
export const notificationTemplateRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  createServiceToken<NotificationTemplateRegistry>(
    '@nocobase/app-plugin-notification/templates',
  );

/** The same registry under its newer name: register notification kinds here. */
/** @deprecated Use NotificationService.templates from @nocobase/notification. Removed in phase 4. */
export const notificationKindRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  notificationTemplateRegistryToken;

/** @deprecated Use NotificationDeliveryStore from @nocobase/notification. Removed in phase 4. */
export type NotificationStore = core.NotificationDeliveryStore;
/** @deprecated Use NotificationLocaleResolver from @nocobase/notification. Removed in phase 4. */
export type NotificationUserLocales = core.NotificationLocaleResolver;
/** @deprecated Use NotificationSendInput from @nocobase/notification. Removed in phase 4. */
export type NotificationSendInput<C extends core.NotificationChannelMap> =
  core.BatchInput<C>;
/** @deprecated Use NotificationSendResult from @nocobase/notification. Removed in phase 4. */
export type NotificationSendResult = core.BatchResult;
/** @deprecated Use DatabaseNotificationDeliveryStore from @nocobase/notification. Removed in phase 4. */
export type DatabaseNotificationStore = core.DatabaseNotificationDeliveryStore;
/** @deprecated Use DatabaseNotificationDeliveryStore from @nocobase/notification. Removed in phase 4. */
export const DatabaseNotificationStore: typeof core.DatabaseNotificationDeliveryStore =
  core.DatabaseNotificationDeliveryStore;
/** @deprecated Use createDatabaseNotificationDeliveryStore from @nocobase/notification. Removed in phase 4. */
export const createDatabaseNotificationStore: typeof core.createDatabaseNotificationDeliveryStore =
  core.createDatabaseNotificationDeliveryStore;
