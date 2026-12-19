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
  MAIL_ACCESS,
  AdminSyncRunParams,
  MailAdminSyncRunSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailRetryAdminSyncRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsManage;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/settings/syncRuns/:syncRunId/retry',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailRetryAdminSyncRun',
        "Retry any member's synchronization run",
        { '200': dataResponse(MailAdminSyncRunSchema) },
        {
          description:
            "Starts a new run for a failed or cancelled one, as its owner's own retry would.",
          errors: {
            400: 'The run is not failed or cancelled (`MAIL_SYNC_RUN_STATE_INVALID`) or its account is not active (`MAIL_ACCOUNT_INACTIVE`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AdminSyncRunParams),
      async (context) =>
        context.json({
          data: await mail.retryManagedSyncRun(
            operationContext(context),
            context.req.valid('param').syncRunId,
          ),
        }),
    );
  });

export default mailRetryAdminSyncRun;
