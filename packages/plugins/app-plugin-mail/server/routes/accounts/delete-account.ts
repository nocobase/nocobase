import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  AccountParams,
  MailAccountSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteAccount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).delete(
      '/me/mail/accounts/:accountId',
      authentication.required(),
      requireSignInSession(),
      describeMailRoute(
        'session',
        'mailDeleteAccount',
        'Remove an account',
        {
          '202': dataResponse(
            MailAccountSchema,
            'Removal started. The body holds the account in its `removing` state, or is empty when the background removal has already deleted it.',
          ),
        },
        {
          description:
            'Removal is asynchronous: the account is marked `removing` and a background task deletes its messages and Provider subscriptions.',
          errors: { 404: true },
        },
      ),
      apiValidator('param', AccountParams),
      async (context) => {
        const account = await mail.removeAccount(
          operationContext(context),
          context.req.valid('param').accountId,
        );
        return account
          ? context.json({ data: account }, 202)
          : context.body(null, 202);
      },
    );
  });

export default mailDeleteAccount;
