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
  SubmissionsQuery,
  MailPageListMeta,
  MailSubmissionLogSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListSubmissions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/mail/submissions',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailListSubmissions',
        "List the caller's sent and scheduled messages",
        { '200': listResponse(MailSubmissionLogSchema, MailPageListMeta) },
        {
          description:
            "With `groupByBatch`, `pageSize` and `meta.total` count entries: a single send, scheduled ones included, is one entry, and a bulk send is one entry answered with every recipient's submission. With `bulkOnly` as well, only bulk sends.",
        },
      ),
      apiValidator('query', SubmissionsQuery),
      async (context) => {
        const { page, pageSize, bulkOnly, groupByBatch } =
          context.req.valid('query');
        const result = await mail.listSubmissionsPage(
          operationContext(context),
          bulkOnly ?? false,
          (page - 1) * pageSize,
          groupByBatch ?? false,
          pageSize,
        );
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default mailListSubmissions;
