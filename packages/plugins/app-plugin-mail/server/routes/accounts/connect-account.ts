import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  ConnectAccountInput,
  MailAccountSchema,
  providerRateLimited,
  providerUnavailable,
  describeMailRoute,
  connectSyncFolders,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailConnectAccount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/accounts/connect',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailConnectAccount',
        'Connect an account with credentials',
        { '201': dataResponse(MailAccountSchema) },
        {
          description:
            'Verifies the address, user name and password against a credentials Provider (such as IMAP/SMTP) before storing anything, then creates the account and starts its first synchronization. OAuth Providers connect through `mailCreateAuthorization` instead.',
          errors: {
            400: 'The server settings changed during verification (`MAIL_PROVIDER_CHANGED`), the named mail Provider is not configured or is disabled (`MAIL_PROVIDER_UNAVAILABLE`), the Provider refused the sign-in with these credentials (`MAIL_ACCOUNT_CREDENTIALS_INVALID`, with a field violation on `password`), or the Provider rejected the request otherwise (`MAIL_PROVIDER_REQUEST_FAILED`).',
            413: true,
            429: providerRateLimited,
            503: providerUnavailable,
          },
        },
      ),
      apiValidator('json', ConnectAccountInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json(
          {
            data: await mail.connectAccount(operationContext(context), {
              provider: { type: input.type, name: input.name },
              address: input.address,
              ...(input.displayName !== undefined
                ? { displayName: input.displayName }
                : {}),
              username: input.username ?? input.address,
              password: input.password,
              initialSyncReceivedAfter: input.initialSyncReceivedAfter,
              ...connectSyncFolders(input.syncFolderIds),
            }),
          },
          201,
        );
      },
    );
  });

export default mailConnectAccount;
