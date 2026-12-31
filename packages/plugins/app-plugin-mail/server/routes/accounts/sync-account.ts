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
  AccountParams,
  StartSyncInput,
  MailSyncRunSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailSyncAccount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/accounts/:accountId/sync',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailSyncAccount',
        'Start synchronizing an account',
        {
          '202': dataResponse(
            MailSyncRunSchema,
            'Synchronization was queued; follow it with `mailGetSyncRun`.',
          ),
        },
        {
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`), an incremental synchronization was requested before the initial one completed (`MAIL_INITIAL_SYNC_REQUIRED`), or an initial synchronization has no start date (`INVALID_MAIL_REQUEST`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', AccountParams),
      apiValidator('json', StartSyncInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json(
          {
            data: await mail.startSync(operationContext(context), {
              accountId: context.req.valid('param').accountId,
              ...(input.mode !== undefined ? { mode: input.mode } : {}),
              ...(input.receivedAfter !== undefined
                ? { receivedAfter: input.receivedAfter }
                : {}),
            }),
          },
          202,
        );
      },
    );
  });

export default mailSyncAccount;
