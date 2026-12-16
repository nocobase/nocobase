import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  ManagedLogsQuery,
  MailLogCursorListMeta,
  MailAdminSyncRunSchema,
  describeMailRoute,
  requireMailAccess,
  rejectPageNumber,
  logPage,
  managedLogFilter,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListAdminSyncRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsRead;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/settings/syncRuns',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListAdminSyncRuns',
        "List every member's synchronization runs",
        { '200': listResponse(MailAdminSyncRunSchema, MailLogCursorListMeta) },
        {
          description:
            'Newest first, paged by `pageToken`. `canManage` is true for a caller who also holds `mail.admin/manage`. A failure carries its code and category only.',
          errors: {
            400: '`pageToken` is not a token this list answered, or the request pages by `page`, which this list replaced with `pageToken` (`INVALID_MAIL_REQUEST`).',
          },
        },
      ),

      rejectPageNumber,
      apiValidator('query', ManagedLogsQuery),
      async (context) => {
        const query = context.req.valid('query');
        const result = await mail.listManagedSyncRunsPage(
          operationContext(context),
          query.pageToken,
          query.pageSize,
          managedLogFilter(query),
          await context.get('authz').can(MAIL_ACCESS.settingsManage),
        );
        return context.json(logPage(query.pageSize, result));
      },
    );
  });

export default mailListAdminSyncRuns;
