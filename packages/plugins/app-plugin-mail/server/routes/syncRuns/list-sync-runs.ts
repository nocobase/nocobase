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
  SyncRunsQuery,
  MailPageListMeta,
  MailSyncRunSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListSyncRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/syncRuns',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListSyncRuns',
        "List the caller's synchronization runs",
        {
          '200': listResponse(MailSyncRunSchema, MailPageListMeta),
        },
      ),
      apiValidator('query', SyncRunsQuery),
      async (context) => {
        const { page, pageSize } = context.req.valid('query');
        const result = await mail.listSyncRunsPage(
          operationContext(context),
          (page - 1) * pageSize,
          pageSize,
        );
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default mailListSyncRuns;
