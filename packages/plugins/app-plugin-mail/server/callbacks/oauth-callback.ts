import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppIdentityConfig } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineRootRoutes,
  type AppRootRouteContribution,
} from '@nocobase/app-server/router';
import type { ServiceResolver } from '@nocobase/service-provider';
import { Hono, type Context } from 'hono';
import {
  ApiError,
  apiErrorHandler,
  getRequestId,
} from '@nocobase/app-server/router';
import { loggingToken } from '@nocobase/app-server/logging';
import { localized } from '../route-kit.js';

import {
  resolveMailConfig,
  resolveMailOAuthCallbackPath,
  resolveMailOAuthCallbackUrl,
  resolveMailOAuthOrigin,
  resolveMailOAuthReturnUrl,
} from '../config.js';
import {
  clearMailOAuthBrowserBindingCookie,
  isHttpsOrigin,
  readMailOAuthBrowserBindingCookie,
} from '../oauth-browser-binding.js';
import { mailServiceToken } from '../tokens.js';

/**
 * Public OAuth callback secured by a short-lived, one-time state transaction bound to the browser that started it:
 * the request must carry the binding cookie set when the authorization started, and a signed-in request must belong
 * to the user who started it. Otherwise the state is left unconsumed and the Provider code is never exchanged.
 */
export const mailOAuthCallbackRoutes: AppRootRouteContribution<AppPluginApplication> =
  defineRootRoutes(({ config, container, publicBasePath }) => {
    const router = new Hono().onError(apiErrorHandler);
    const mail = container.resolve(mailServiceToken);
    const mailConfig = resolveMailConfig(config.get('mail'));
    const callbackPath = resolveMailOAuthCallbackPath(
      mailConfig.oauthCallbackUrl,
      publicBasePath,
    );

    router.get(callbackPath, async (context) => {
      const state = context.req.query('state');
      if (!state) {
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'mail',
          reason: 'MAIL_AUTHORIZATION_STATE_REQUIRED',
          message: 'Mail authorization state is required.',
          ...localized(context, 'errors.authorizationStateRequired'),
        });
      }
      const requestOrigin = new URL(context.req.url).origin;
      const origin = resolveMailOAuthOrigin(
        config.get<AppIdentityConfig>('app')?.publicOrigin,
        requestOrigin,
      );
      const browserBinding = readMailOAuthBrowserBindingCookie(context, state);
      // The binding is single-use whatever the outcome.
      clearMailOAuthBrowserBindingCookie(context, state, {
        callbackUrl: resolveMailOAuthCallbackUrl(
          resolveMailConfig(config.get('mail')).oauthCallbackUrl,
          origin,
          publicBasePath,
        ),
        secure: isHttpsOrigin(origin),
      });
      let stage = 'browserBinding';
      try {
        if (!browserBinding) {
          throw new Error('Mail authorization browser binding is missing.');
        }
        stage = 'session';
        const sessionUserId = await signedInUserId(container, context);
        stage = 'authorization';
        const account = await mail.completeAuthorization({
          state,
          browserBinding,
          ...(sessionUserId !== undefined ? { sessionUserId } : {}),
          code: context.req.query('code'),
          error: context.req.query('error'),
          errorDescription: context.req.query('error_description'),
        });
        return context.redirect(
          resolveMailOAuthReturnUrl(
            resolveMailConfig(config.get('mail')).oauthReturnUrl,
            requestOrigin,
            publicBasePath,
            'success',
            account.id,
          ),
        );
      } catch {
        // Provider errors can include the authorization code and credentials.
        if (container.has(loggingToken))
          container
            .resolve(loggingToken)
            .getLogger('mail')
            .warn(
              { stage, requestId: getRequestId(context) },
              'Mail authorization callback failed.',
            );
        return context.redirect(
          resolveMailOAuthReturnUrl(
            resolveMailConfig(config.get('mail')).oauthReturnUrl,
            requestOrigin,
            publicBasePath,
            'failure',
          ),
        );
      }
    });

    return router;
  });

/**
 * The user the callback request is signed in as, or `undefined` when it carries no session. A session that cannot be
 * read throws, so the callback fails before it consumes the state rather than skipping the check of who started it.
 */
async function signedInUserId(
  container: ServiceResolver,
  context: Context,
): Promise<string | undefined> {
  if (!container.has(authenticationToken)) return undefined;
  const session = await container
    .resolve(authenticationToken)
    .getSession(context.req.raw.headers, { disableRefresh: true });
  return session?.user.id;
}
