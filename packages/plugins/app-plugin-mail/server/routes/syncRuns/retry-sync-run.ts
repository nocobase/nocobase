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
  SyncRunParams,
  MailSyncRunSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailRetrySyncRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/syncRuns/:syncRunId/retry',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailRetrySyncRun',
        'Retry a synchronization run',
        { '202': dataResponse(MailSyncRunSchema, 'The run was queued again.') },
        {
          errors: {
            400: 'The run is not failed or cancelled (`MAIL_SYNC_RUN_STATE_INVALID`), its account is being removed or is not active (`MAIL_ACCOUNT_REMOVING`, `MAIL_ACCOUNT_INACTIVE`), or an incremental run is retried before the initial synchronization completed (`MAIL_INITIAL_SYNC_REQUIRED`).',
            404: true,
          },
        },
      ),
      apiValidator('param', SyncRunParams),
      async (context) =>
        context.json(
          {
            data: await mail.retrySyncRun(
              operationContext(context),
              context.req.valid('param').syncRunId,
            ),
          },
          202,
        ),
    );
  });

export default mailRetrySyncRun;
