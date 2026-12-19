import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import {
  type Auth,
  type AuthEnv,
  isServiceAccount,
} from '@nocobase/app-plugin-authentication';
import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import type { ErrorHandler, MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';
import { verificationError } from './services/verification.js';
import { apiErrorResponse } from '@nocobase/app-server/router';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Verification'];

/** Reusable sessionSecurity for this plugin's API routes. */
export const sessionSecurity: { cookieAuth: string[] }[] = [{ cookieAuth: [] }];

/** Reusable sessionErrors for this plugin's API routes. */
export const sessionErrors: Record<
  number,
  ReturnType<typeof apiErrorResponse>
> = {
  401: apiErrorResponse(401),
  403: apiErrorResponse(403),
  500: apiErrorResponse(500),
};

/** Reusable verificationError for this plugin's API routes. */
export { verificationError } from './services/verification.js';

/** Reusable verificationServiceToken for this plugin's API routes. */
export { verificationServiceToken } from './tokens.js';

/** Reusable sendInput for this plugin's API routes. */
export { sendInput } from './routes/schemas.js';

/** Reusable timingSchema for this plugin's API routes. */
export { timingSchema } from './routes/schemas.js';

/** Reusable stepUpInput for this plugin's API routes. */
export { stepUpInput } from './routes/schemas.js';

/** Reusable stepUpSchema for this plugin's API routes. */
export { stepUpSchema } from './routes/schemas.js';

/** Reusable phoneSchema for this plugin's API routes. */
export { phoneSchema } from './routes/schemas.js';

/** Reusable phoneInput for this plugin's API routes. */
export { phoneInput } from './routes/schemas.js';

/** Render verification failures, including Retry-After when a send or check is throttled. */
export const handleVerificationError: ErrorHandler = (error, context) => {
  if (
    error instanceof ApiError &&
    error.domain === 'verification' &&
    error.code === 429
  ) {
    context.header('Retry-After', String(error.metadata?.retryAfterSeconds));
  }
  return apiErrorHandler(error, context);
};

/** Keep OTP and phone data out of caches, including responses refused by authentication. */
export const noVerificationCache: MiddlewareHandler<AuthEnv> = async (
  context,
  next,
) => {
  context.header('Cache-Control', 'no-store');
  await next();
};

/** Restrict identified callers to ordinary person sessions. */
export const requirePerson =
  (auth: Auth): MiddlewareHandler<AuthEnv> =>
  async (context, next) => {
    const session = context.get('auth');
    if (
      session &&
      (isServiceAccount(session.user) ||
        (await auth.isScopedSession(session, context.req.raw)))
    ) {
      throw verificationError(
        'PERMISSION_DENIED',
        'VERIFICATION_SESSION_REQUIRED',
        'A signed-in person is required.',
      );
    }
    await next();
  };

/** @deprecated Use requireSignInSession() followed by requirePerson(auth) in new routes. */
export function requireUnscopedPerson(auth: Auth): MiddlewareHandler<AuthEnv> {
  return every(requireSignInSession(), requirePerson(auth));
}
