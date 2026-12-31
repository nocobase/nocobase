import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { type AppIdentityConfig } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  resolveMailConfig,
  resolveMailOAuthCallbackUrl,
  resolveMailOAuthOrigin,
  mailServiceToken,
  StartAuthorizationInput,
  MailAuthorizationSchema,
  describeMailRoute,
  connectSyncFolders,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  createMailOAuthBrowserBinding,
  isHttpsOrigin,
  setMailOAuthBrowserBindingCookie,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateAuthorization: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config, publicBasePath }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/authorizations',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailCreateAuthorization',
        'Start connecting an OAuth account',
        { '201': dataResponse(MailAuthorizationSchema) },
        {
          description:
            'Answers the Provider authorization URL to open in a browser. The Provider redirects back to the Mail OAuth callback, which creates the account; that callback is a browser flow and is not part of this API. The response sets a short-lived HttpOnly cookie, limited to the callback path, that binds the authorization to the calling browser: the callback completes only in a browser that presents it.',
          errors: {
            400: 'The named mail Provider is not configured or is disabled (`MAIL_PROVIDER_UNAVAILABLE`), or its configuration does not allow the requested `scopes` (`MAIL_PROVIDER_REQUEST_FAILED`).',
            413: true,
          },
        },
      ),
      apiValidator('json', StartAuthorizationInput),
      async (context) => {
        const input = context.req.valid('json');
        const identity = config.get<AppIdentityConfig>('app')!;
        const origin = resolveMailOAuthOrigin(
          identity.publicOrigin,
          new URL(context.req.url).origin,
        );
        const configuredMail = resolveMailConfig(config.get('mail'));
        const redirectUri = resolveMailOAuthCallbackUrl(
          configuredMail.oauthCallbackUrl,
          origin,
          publicBasePath,
        ).toString();
        const browserBinding = createMailOAuthBrowserBinding();
        const started = await mail.startAuthorization(
          operationContext(context),
          {
            provider: { type: input.type, name: input.name },
            redirectUri,
            ...(input.scopes !== undefined ? { scopes: input.scopes } : {}),
            initialSyncReceivedAfter: input.initialSyncReceivedAfter,
            ...connectSyncFolders(input.syncFolderIds),
            browserBinding,
          },
        );
        setMailOAuthBrowserBindingCookie(
          context,
          started.state,
          browserBinding,
          { callbackUrl: redirectUri, secure: isHttpsOrigin(origin) },
        );
        return context.json({ data: started }, 201);
      },
    );
  });

export default mailCreateAuthorization;
