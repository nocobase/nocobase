import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import { apiErrorResponse } from '@nocobase/app-server/router';
import { type MiddlewareHandler } from 'hono';
import { z } from 'zod';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Notification'];

/** Reusable description for this plugin's API routes. */
export const description =
  "Reads and changes only the signed-in user's own preferences; every signed-in user has them, so no permission is checked.";

/** Reusable errorResponses for this plugin's API routes. */
export const errorResponses: Record<
  number,
  ReturnType<typeof apiErrorResponse>
> = {
  401: apiErrorResponse(401),
  500: apiErrorResponse(500),
};

/** Reusable preferencesInput for this plugin's API routes. */
export const preferencesInput: z.ZodObject<{
  items: z.ZodArray<
    z.ZodObject<{
      kind: z.ZodString;
      channelType: z.ZodString;
      enabled: z.ZodBoolean;
    }>
  >;
}> = z.strictObject({
  items: z
    .array(
      z.strictObject({
        kind: z.string().min(1).max(200),
        channelType: z.string().min(1).max(64),
        enabled: z.boolean(),
      }),
    )
    .min(1)
    .max(500),
});
/** Keep personal notification preferences out of caches. */
export const noStore: MiddlewareHandler<AuthEnv> = async (context, next) => {
  context.header('Cache-Control', 'no-store');
  await next();
};

/** Reusable notificationErrorHandler for this plugin's API routes. */
export { notificationErrorHandler } from '../http-errors.js';

/** Reusable notificationRuntimeToken for this plugin's API routes. */
export { notificationRuntimeToken } from '../runtime.js';

/** Reusable preferencesSchema for this plugin's API routes. */
export { preferencesSchema } from '../routes/settings-schemas.js';

/** Reusable notificationApiError for this plugin's API routes. */
export { notificationApiError } from '../http-errors.js';

/** Reusable NotificationPreferenceError for this plugin's API routes. */
export { NotificationPreferenceError } from '@nocobase/notification';

/** Limits a route per signed-in user; `notification.rateLimits` overrides the defaults. */
export { notificationRateLimit, rateLimitedResponse } from '../rate-limit.js';
