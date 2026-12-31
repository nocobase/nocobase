import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import {
  notificationAccess,
  type NotificationSettingsAction,
} from '../../shared/access.js';
import { DEFAULT_LOG_PAGE_SIZE, MAX_LOG_PAGE_SIZE } from '../routes/schemas.js';
import {
  DELIVERY_OUTCOMES,
  type NotificationDeliveryOutcome,
} from '../routes/settings-schemas.js';
import {
  kindChannelQuery,
  templateSchema,
} from '../routes/template-schemas.js';
/** Reusable SettingsEnv for this plugin's API routes. */
export type SettingsEnv = {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Notification'];

/** Reusable readAccess for this plugin's API routes. */
export const readAccess =
  'Requires the `read` action of the `notification` settings item.';

/** Reusable manageAccess for this plugin's API routes. */
export const manageAccess =
  'Requires the `manage` action of the `notification` settings item.';

export { kindChannelQuery };

/** @deprecated Retained for ejected routes. kindParams for this plugin's API routes. */
export const kindParams: z.ZodObject<{ kindId: z.ZodString }> = z.object({
  kindId: z.string().min(1).max(200),
});

/** Reusable deliveryListQuery for this plugin's API routes. */
export const deliveryListQuery: z.ZodObject<{
  status: z.ZodOptional<z.ZodEnum<{ [K in NotificationDeliveryOutcome]: K }>>;
  channel: z.ZodOptional<z.ZodString>;
  kind: z.ZodOptional<z.ZodString>;
  q: z.ZodOptional<z.ZodString>;
  from: z.ZodOptional<z.ZodISODateTime>;
  to: z.ZodOptional<z.ZodISODateTime>;
  pageSize: z.ZodDefault<z.ZodCoercedNumber>;
  page: z.ZodOptional<z.ZodCoercedNumber>;
  pageToken: z.ZodOptional<z.ZodString>;
}> = z.object({
  status: z.enum(DELIVERY_OUTCOMES).optional().meta({
    description:
      '`pending` covers deliveries waiting, preparing or being submitted.',
  }),
  channel: z
    .string()
    .min(1)
    .max(200)
    .optional()
    .meta({ description: 'A channel name.' }),
  kind: z.string().min(1).max(200).optional(),
  q: z.string().trim().min(1).max(200).optional().meta({
    description:
      'An exact recipient (user id, address or device id), notification id, source reference id, source label or idempotency key.',
  }),
  from: z.iso
    .datetime({ offset: true })
    .optional()
    .meta({ description: 'Created at or after this instant.' }),
  to: z.iso
    .datetime({ offset: true })
    .optional()
    .meta({ description: 'Created before this instant.' }),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_LOG_PAGE_SIZE)
    .default(DEFAULT_LOG_PAGE_SIZE),
  page: z.coerce.number().int().min(1).max(100_000).optional().meta({
    description:
      'The 1-based page to list, `pageSize` rows each. Use it instead of `pageToken` to jump to any page.',
  }),
  pageToken: z.string().min(1).max(2_048).optional().meta({
    description:
      'Continues after the page that returned it as `meta.nextPageToken`. Ignored with `page`.',
  }),
});

/** The body of `PUT /notifications/kinds/:kindId/template`; text is trimmed, and blank text is refused. */
export const templateUpdateInput: z.ZodObject<{
  locale: z.ZodString;
  channelType: z.ZodOptional<z.ZodString>;
  revision: z.ZodNumber;
  overrides: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodString>;
  }>;
}> = z.strictObject({
  ...kindChannelQuery.shape,
  locale: z.string().trim().min(1).max(50),
  revision: z.number().int().nonnegative(),
  overrides: z.strictObject({
    title: z.string().trim().min(1).max(2000).optional(),
    body: z.string().trim().min(1).max(16000).optional(),
  }),
});

/** Reusable retryInput for this plugin's API routes. */
export const retryInput: z.ZodObject<{ reason: z.ZodString }> = z.strictObject({
  reason: z.string().trim().min(1).max(500).meta({
    description: 'Why the delivery is retried; kept in its retry audit.',
  }),
});

/** @deprecated Retained for ejected routes. kindSchema for this plugin's API routes. */
export const kindSchema: z.ZodIntersection<
  z.ZodObject<{ sentLast7Days: z.ZodNumber }>,
  typeof templateSchema
> = z
  .object({
    sentLast7Days: z.number().int().min(0).meta({
      description: 'Sends made for the kind in the last seven days.',
    }),
  })
  .and(templateSchema);
/** Require the notification settings grant and keep its response out of caches. */
export const access =
  (action: NotificationSettingsAction): MiddlewareHandler<SettingsEnv> =>
  async (context, next) => {
    await context.get('authz').require(notificationAccess(action));
    context.header('Cache-Control', 'no-store');
    await next();
  };

/** Reusable notificationErrorHandler for this plugin's API routes. */
export { notificationErrorHandler } from '../http-errors.js';

/** Reusable notificationRuntimeToken for this plugin's API routes. */
export { notificationRuntimeToken } from '../runtime.js';

/** Reusable channelSchema for this plugin's API routes. */
export { channelSchema } from '../routes/settings-schemas.js';

/** Reusable channelTypeSchema for this plugin's API routes. */
export { channelTypeSchema } from '../routes/settings-schemas.js';

/** Reusable deliverySettingsSchema for this plugin's API routes. */
export { deliverySettingsSchema } from '../routes/settings-schemas.js';

/** Reusable notificationApiError for this plugin's API routes. */
export { notificationApiError } from '../http-errors.js';

/** Reusable notificationText for this plugin's API routes. */
export { notificationText } from '../http-errors.js';

/** Adds the recipient user's name to delivery log entries filed under a user id. */
export { withRecipientNames } from '../recipient-names.js';

/** Adds the cause and the fix of each failure, in the request's language, to what the delivery log shows. */
export { testDelivery, withErrorGuidance } from '../error-guidance.js';

/** Resolves text a channel type or plugin supplied in the request's language. */
export { resolveRequestText } from '../http-errors.js';

/** Reusable NotificationChannelTestError for this plugin's API routes. */
export { NotificationChannelTestError } from '@nocobase/notification';

/** Reusable channelParams for this plugin's API routes. */
export { channelParams } from '../routes/settings-schemas.js';

/** Reusable testResultSchema for this plugin's API routes. */
export { testResultSchema } from '../routes/settings-schemas.js';

/** Reusable notificationTemplateDefaultText for this plugin's API routes. */
export { notificationTemplateDefaultText } from '../templates.js';

/** @deprecated Retained for ejected routes. notificationTemplateRegistryToken for this plugin's API routes. */
export { notificationTemplateRegistryToken } from '../templates.js';

/** Reusable NotificationTemplateInvalidError for this plugin's API routes. */
export { NotificationTemplateInvalidError } from '../templates.js';

/** Reusable templateQuery for this plugin's API routes. */
export { templateQuery } from '../routes/template-schemas.js';

/** Reusable templateSchema for this plugin's API routes. */
export { templateSchema } from '../routes/template-schemas.js';

/** Reusable previewInput for this plugin's API routes. */
export { previewInput } from '../routes/template-schemas.js';

/** Reusable previewSchema for this plugin's API routes. */
export { previewSchema } from '../routes/template-schemas.js';

/** Reusable NotificationDeliveryStatus for this plugin's API routes. */
export { type NotificationDeliveryStatus } from '@nocobase/notification';

/** Reusable encodePageToken for this plugin's API routes. */
export { encodePageToken } from '../routes/page-token.js';

/** Reusable parsePageToken for this plugin's API routes. */
export { parsePageToken } from '../routes/page-token.js';

/** Reusable DELIVERY_OUTCOMES for this plugin's API routes. */
export { DELIVERY_OUTCOMES } from '../routes/settings-schemas.js';

/** Reusable OUTCOME_STATUSES for this plugin's API routes. */
export { OUTCOME_STATUSES } from '../routes/settings-schemas.js';

/** Reusable deliveryListMeta for this plugin's API routes. */
export { deliveryListMeta } from '../routes/settings-schemas.js';

/** Reusable deliveryLogEntrySchema for this plugin's API routes. */
export { deliveryLogEntrySchema } from '../routes/settings-schemas.js';

/** Reusable NotificationDeliveryOutcome for this plugin's API routes. */
export { type NotificationDeliveryOutcome } from '../routes/settings-schemas.js';

/** Reusable deliveryLogDetailsSchema for this plugin's API routes. */
export { deliveryLogDetailsSchema } from '../routes/settings-schemas.js';

/** Reusable deliveryParams for this plugin's API routes. */
export { deliveryParams } from '../routes/settings-schemas.js';

/** Reusable NotificationDeliveryRetryError for this plugin's API routes. */
export { NotificationDeliveryRetryError } from '@nocobase/notification';

/** Limits a route per signed-in user; `notification.rateLimits` overrides the defaults. */
export { notificationRateLimit, rateLimitedResponse } from '../rate-limit.js';

/** Reusable NotificationTransportUnavailableError for this plugin's API routes. */
export { NotificationTransportUnavailableError } from '@nocobase/notification';

/** Requirement text of the routes that change channels and runtime settings. */
export const configureAccess =
  'Requires the `configure` action of the `notification` settings item.';

/** Whether the caller may change channels and runtime settings. */
export const canConfigure = (context: {
  get(key: 'authz'): AuthorizationEnv['Variables']['authz'];
}): Promise<boolean> =>
  context.get('authz').can(notificationAccess('configure'));

/** Schemas of the routes that read and change channels and runtime settings. */
export {
  createChannelInput,
  runtimeSettingsSchema,
  settingsChangeSchema,
  settingsConfigurationSchema,
  updateChannelInput,
  updateRuntimeSettingsInput,
} from '../routes/settings-schemas.js';

/** Reads and changes channels and runtime settings through the application's configuration. */
export {
  addableChannelTypes,
  channelConfigViews,
  configuredChannels,
  createNotificationChannel,
  deleteNotificationChannel,
  fieldView,
  NOTIFICATION_RUNTIME_SETTINGS,
  notificationSettingsErrorHandler,
  readRuntimeSettings,
  settingsConfiguration,
  toNotificationSettingsError,
  unattachedEntries,
  updateNotificationChannel,
  updateRuntimeSettings,
} from '../settings-configuration.js';
