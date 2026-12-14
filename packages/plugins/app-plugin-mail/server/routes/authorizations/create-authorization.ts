import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  type MailConfig,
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
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateAuthorization: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config, publicBasePath }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/authorizations',
      authentication.required(),
      requireSignInSession(),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailCreateAuthorization',
        'Start connecting an OAuth account',
        { '201': dataResponse(MailAuthorizationSchema) },
        {
          description:
            'Answers the Provider authorization URL to open in a browser. The Provider redirects back to the Mail OAuth callback, which creates the account; that callback is a browser flow and is not part of this API.',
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
        const configuredMail = config.get<MailConfig>('mail')!;
        return context.json(
          {
            data: await mail.startAuthorization(operationContext(context), {
              provider: { type: input.type, name: input.name },
              redirectUri: resolveMailOAuthCallbackUrl(
                configuredMail.oauthCallbackUrl,
                origin,
                publicBasePath,
              ).toString(),
              ...(input.scopes !== undefined ? { scopes: input.scopes } : {}),
              initialSyncReceivedAfter: input.initialSyncReceivedAfter,
              ...connectSyncFolders(input.syncFolderIds),
            }),
          },
          201,
        );
      },
    );
  });

export default mailCreateAuthorization;
