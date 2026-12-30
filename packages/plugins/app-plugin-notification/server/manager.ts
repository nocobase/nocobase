export * from '@nocobase/notification';
export {
  type BatchInput as NotificationSendInput,
  type BatchResult as NotificationSendResult,
  type DeliveryService as NotificationService,
  type NotificationLocaleResolver as NotificationUserLocales,
  DatabaseNotificationDeliveryStore as DatabaseNotificationStore,
  createDatabaseNotificationDeliveryStore as createDatabaseNotificationStore,
  type NotificationDeliveryStore as NotificationStore,
} from '@nocobase/notification';
export type { NotificationChannelSchemas } from './compat/legacy-channel-schemas.js';
import './compat/channel-schemas-bridge.js';
