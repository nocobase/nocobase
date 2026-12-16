import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  AccountParams,
  ListFoldersQuery,
  MailFolderListMeta,
  MailFolderSchema,
  describeMailRoute,
  operationContext,
  boundedList,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailListFolders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).get(
      '/me/mail/accounts/:accountId/folders',
      authentication.required(),
      describeMailRoute(
        'personal',
        'mailListFolders',
        "List an account's folders",
        { '200': listResponse(MailFolderSchema, MailFolderListMeta) },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AccountParams),
      apiValidator('query', ListFoldersQuery),
      async (context) => {
        const { accountId } = context.req.valid('param');
        if (!context.req.valid('query').includeUnsynced)
          return context.json(
            boundedList(
              await mail.listFolders(operationContext(context), accountId),
            ),
          );
        const { folders, complete, failed, initialSyncCompleted } =
          await mail.listFolderChoices(operationContext(context), accountId);
        return context.json({
          data: folders,
          meta: {
            total: folders.length,
            complete,
            failed,
            initialSyncCompleted,
          },
        });
      },
    );
  });

export default mailListFolders;
