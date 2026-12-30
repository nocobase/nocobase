export * from '@nocobase/notification';
export type { DeliveryService as NotificationService } from './compat/legacy-service.js';
export {
  type BatchInput as NotificationSendInput,
  type BatchResult as NotificationSendResult,
  type NotificationLocaleResolver as NotificationUserLocales,
  DatabaseNotificationDeliveryStore as DatabaseNotificationStore,
  createDatabaseNotificationDeliveryStore as createDatabaseNotificationStore,
  type NotificationDeliveryStore as NotificationStore,
} from '@nocobase/notification';
export type { NotificationChannelSchemas } from './compat/legacy-channel-schemas.js';
import './compat/channel-schemas-bridge.js';
export {
  NotificationRegistry,
  createNotificationRegistry,
} from './registry.js';
export {
  NotificationTemplateRegistry,
  type NotificationTemplateDefinition,
  type NotificationKindDefinition,
  notificationTemplateRegistryToken,
  notificationKindRegistryToken,
} from './templates.js';
export {
  notificationServiceToken,
  notificationExtensionRegistryToken,
  notificationUserLocalesToken,
} from './tokens.js';
export { default as notificationServerLocales } from './locales/index.js';
export { default } from './plugin.js';
export {
  NotificationProvider,
  type NotificationProviderApplicationConfig,
} from './providers/notification.js';
export * from './router.js';
export * from '../shared/access.js';

export type {
  NotificationExtensionRegistry,
  NotificationProviderContext,
  NotificationChannelContext,
  NotificationChannelDefinition,
  NotificationProviderDefinition,
} from './compat/channel-registry.js';
