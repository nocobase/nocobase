// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { NotificationExtensionRegistry } from './channel-registry.js';
import type { DeliveryService as NotificationService } from './legacy-service.js';
import type { NotificationLocaleResolver as NotificationUserLocales } from '@nocobase/notification';

/** @deprecated Use @nocobase/notification. */
export const notificationServiceToken: ServiceToken<NotificationService> =
  createServiceToken<NotificationService>(
    '@nocobase/app-plugin-notification/service',
  );

/** @deprecated Use @nocobase/notification. */
export const notificationExtensionRegistryToken: ServiceToken<NotificationExtensionRegistry> =
  createServiceToken<NotificationExtensionRegistry>(
    '@nocobase/app-plugin-notification/extension-registry',
  );

/**
 * Where `notify()` reads each person's language. The users plugin provides it; without it everyone receives the
 * application's default language.
 */
/** @deprecated Use @nocobase/notification. */
export const notificationUserLocalesToken: ServiceToken<NotificationUserLocales> =
  createServiceToken<NotificationUserLocales>(
    '@nocobase/app-plugin-notification/user-locales',
  );

import type { LegacyTemplateRegistryAdapter as NotificationTemplateRegistry } from './template-registry.js';
/** @deprecated Use @nocobase/notification. */
export const notificationTemplateRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  createServiceToken<NotificationTemplateRegistry>(
    '@nocobase/app-plugin-notification/templates',
  );

/** The same registry under its newer name: register notification kinds here. */
/** @deprecated Use @nocobase/notification. */
export const notificationKindRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  notificationTemplateRegistryToken;

/** @deprecated Use @nocobase/notification. */
export type { NotificationDeliveryStore as NotificationStore } from '@nocobase/notification';
