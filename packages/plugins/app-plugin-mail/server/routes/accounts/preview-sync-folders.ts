import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  MailSyncFolderPreviewSchema,
  PreviewSyncFoldersInput,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailPreviewSyncFolders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/accounts/:accountId/previewSyncFolders',
      authentication.required(),
      requireSignInSession(),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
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
