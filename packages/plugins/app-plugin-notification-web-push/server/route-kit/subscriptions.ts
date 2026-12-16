import {
  describeRoute,
  cliRoute,
  dataResponse,
  apiErrorResponse,
} from '@nocobase/app-server/router';
import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import { PushError } from '../subscriptions.js';
import type { ErrorHandler, MiddlewareHandler } from 'hono';

/** Translate push failures into the standard API error envelope. */
export const webPushErrorHandler: ErrorHandler = (error, context) => {
  if (error instanceof PushError) {
    const status = {
      missing: 'NOT_FOUND',
      owned: 'PERMISSION_DENIED',
      unavailable: 'UNAVAILABLE',
      limited: 'RESOURCE_EXHAUSTED',
      endpoint: 'INVALID_ARGUMENT',
      payload: 'INVALID_ARGUMENT',
      paused: 'UNAVAILABLE',
      expired: 'FAILED_PRECONDITION',
      network: 'UNAVAILABLE',
      gateway_auth: 'FAILED_PRECONDITION',
      gateway_limited: 'UNAVAILABLE',
      gateway: 'UNAVAILABLE',
      device_limit_reached: 'ABORTED',
    } as const;
    return apiErrorHandler(
      new ApiError({
        status: status[error.code],
        reason: `PUSH_${error.code.toUpperCase()}`,
        domain: 'webPush',
        message: error.message,
      }),
      context,
    );
  }
  return apiErrorHandler(error, context);
};
/**
 * Device responses are per person: no shared or browser cache may keep them. Mounted before authentication so the
 * `401` and `403` answers carry the header too.
 */
export const noStore: MiddlewareHandler = async (context, next) => {
  context.header('Cache-Control', 'no-store');
  await next();
  context.res.headers.set('Cache-Control', 'no-store');
};
/** Resolve the device owner from the authenticated user. */
export const owner = (context: { get: (key: never) => unknown }): string => {
  const auth = context.get('auth' as never) as
    { user?: { id?: string } } | undefined;
  const userId = auth?.user?.id;
  if (!userId)
    throw new ApiError({
      status: 'UNAUTHENTICATED',
      reason: 'USER_REQUIRED',
      domain: 'webPush',
      message: 'Sign in as a user to manage devices.',
    });
  return userId;
};
/** Describe a Web Push device operation. */
export const describe = (
  access: 'read' | 'session',
  operationId: string,
  summary: string,
  response: ReturnType<typeof dataResponse>,
  errors: Parameters<typeof apiErrorResponse>[0][] = [],
  status: number = 200,
  badRequest?: string,
): ReturnType<typeof describeRoute> =>
  describeRoute({
    operationId,
    summary,
    tags: ['WebPush'],
    ...(access === 'session'
      ? {
          description:
            'Requires a signed-in session. API keys cannot change or test subscriptions.',
        }
      : {}),
    ...cliRoute(false),
    responses: {
      [status]: response,
      401: apiErrorResponse(401),
      ...(access === 'session' ? { 403: apiErrorResponse(403) } : {}),
      500: apiErrorResponse(500),
      ...Object.fromEntries(
        errors.map((code) => [code, apiErrorResponse(code)]),
      ),
      ...(badRequest ? { 400: apiErrorResponse(400, badRequest) } : {}),
    },
  });
/** Reusable PushConfig for this plugin's API routes. */
export { type PushConfig } from '../config.js';

/** Reusable vapidKeys for this plugin's API routes. */
export { vapidKeys } from '../keys.js';

/** Reusable webPushServiceToken for this plugin's API routes. */
export { webPushServiceToken } from '../tokens.js';

/** Reusable Device for this plugin's API routes. */
export { Device } from '../routes/schemas.js';

/** Reusable SubscriptionInput for this plugin's API routes. */
export { SubscriptionInput } from '../subscriptions.js';

/** Reusable PushError for this plugin's API routes. */
export { PushError } from '../subscriptions.js';

/** Reusable Id for this plugin's API routes. */
export { Id } from '../routes/schemas.js';

/** Reusable Changed for this plugin's API routes. */
export { Changed } from '../routes/schemas.js';

/** Reusable Done for this plugin's API routes. */
export { Done } from '../routes/schemas.js';
