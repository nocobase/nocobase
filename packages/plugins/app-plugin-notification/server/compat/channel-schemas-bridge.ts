// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import type { NotificationChannelSchemas as LegacyNotificationChannelSchemas } from './legacy-channel-schemas.js';
declare module '@nocobase/notification' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Declaration merging for existing channel plugins.
  interface NotificationChannelSchemas extends LegacyNotificationChannelSchemas {}
}
