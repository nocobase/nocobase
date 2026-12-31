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
  AccountParams,
  UpdateAccountInput,
  MailUpdatedAccountSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateAccount: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/accounts/:accountId',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailUpdateAccount',
        'Update an account',
        { '200': dataResponse(MailUpdatedAccountSchema) },
        {
          description:
            'Suspends or resumes an account, or changes the folders it synchronizes. A changed `syncFolderIds` restarts the initial synchronization under the new selection and answers that run as `syncRun`: newly selected folders are imported from the account start date, and local messages left in no selected folder are deleted, with their folder links, participants, attachments and IMAP copies. Messages on the mail server are not affected. Use `mailPreviewSyncFolders` to show the count first.',
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`), must be reauthorized before it can be resumed (`MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`), is not active when changing its folders (`MAIL_ACCOUNT_INACTIVE`), or a selected folder is not a folder of the account (`INVALID_MAIL_REQUEST`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', AccountParams),
      apiValidator('json', UpdateAccountInput),
      async (context) =>
        context.json({
          data: await mail.updateAccount(operationContext(context), {
            accountId: context.req.valid('param').accountId,
            status: context.req.valid('json').status,
            ...(context.req.valid('json').syncFolderIds !== undefined
              ? { syncFolderIds: context.req.valid('json').syncFolderIds }
              : {}),
          }),
        }),
    );
  });

export default mailUpdateAccount;
