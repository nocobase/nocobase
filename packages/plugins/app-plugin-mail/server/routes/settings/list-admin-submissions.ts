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
  MailManagedSubmissionSchema,
  MailLogCursorListMeta,
  describeMailRoute,
  requireMailAccess,
  rejectPageNumber,
  logPage,
  managedLogFilter,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListAdminSubmissions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsRead;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/settings/submissions',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListAdminSubmissions',
        "List every member's submissions",
        {
          '200': listResponse(
            MailManagedSubmissionSchema,
            MailLogCursorListMeta,
          ),
        },
        {
          description:
            'Newest first, paged by `pageToken`: account, recipient count, result and failure code, never the subject, body, addresses or attachments.',
          errors: {
            400: '`pageToken` is not a token this list answered, or the request pages by `page`, which this list replaced with `pageToken` (`INVALID_MAIL_REQUEST`).',
          },
        },
      ),

      rejectPageNumber,
      apiValidator('query', ManagedLogsQuery),
      async (context) => {
        const query = context.req.valid('query');
        const result = await mail.listManagedSubmissionsPage(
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

export default mailListAdminSubmissions;
