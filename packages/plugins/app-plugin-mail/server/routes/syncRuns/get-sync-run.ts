import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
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
  MAIL_DOMAIN,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  localized,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailGetSyncRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .get(
        '/mail/syncRuns/:syncRunId',
        authentication.required(),
        authorization.middleware(),
        requireMailAccess(access),
        describeMailRoute(
          access,
          'mailGetSyncRun',
          'Get a synchronization run',
          { '200': dataResponse(MailSyncRunSchema) },
          { errors: { 404: true } },
        ),
        apiValidator('param', SyncRunParams),
        async (context) => {
          const run = await mail.getSyncRun(
            operationContext(context),
            context.req.valid('param').syncRunId,
          );
          if (!run) {
            throw new ApiError({
              status: 'NOT_FOUND',
              reason: 'MAIL_SYNC_RUN_NOT_FOUND',
              domain: MAIL_DOMAIN,
              message: 'Mail sync run was not found.',
              ...localized(context, 'errors.syncRunNotFound'),
            });
          }
          return context.json({ data: run });
        },
      );
  });

export default mailGetSyncRun;
