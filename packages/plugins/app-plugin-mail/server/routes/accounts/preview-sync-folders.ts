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
  AccountParams,
  MailSyncFolderPreviewSchema,
  PreviewSyncFoldersInput,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailPreviewSyncFolders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/accounts/:accountId/previewSyncFolders',
      authentication.required(),
      authorization.middleware(),
      requireMailAccess(access),
      describeMailRoute(
        access,
        'mailPreviewSyncFolders',
        'Preview a change of synchronized folders',
        { '200': dataResponse(MailSyncFolderPreviewSchema) },
        {
          description:
            'Counts the local messages that saving this folder selection with `mailUpdateAccount` would delete, without changing anything.',
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`) or is not active (`MAIL_ACCOUNT_INACTIVE`), or a selected folder is not a folder of the account (`INVALID_MAIL_REQUEST`).',
            404: true,
            413: true,
          },
        },
      ),
      mailJsonBodyLimit,
      apiValidator('param', AccountParams),
      apiValidator('json', PreviewSyncFoldersInput),
      async (context) =>
        context.json({
          data: await mail.previewSyncFolders(
            operationContext(context),
            context.req.valid('param').accountId,
            context.req.valid('json').syncFolderIds,
          ),
        }),
    );
  });

export default mailPreviewSyncFolders;
