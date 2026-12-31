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
  ManageMessagesInput,
  MailManagementActionResultSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailBatchApplyManagedMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.teamProcess;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/management/messages/batchApply',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailBatchApplyManagedMessages',
        'Apply one action to several messages of any user',
        { '200': dataResponse(MailManagementActionResultSchema) },
        {
          description:
            'Each message succeeds or fails on its own; the result reports both. Viewing alone (`mail.team/view`) is not enough.',
          errors: { 413: true },
        },
      ),
      apiValidator('json', ManageMessagesInput),
      async (context) =>
        context.json({
          data: await mail.manageMessages(
            operationContext(context),
            context.req.valid('json'),
          ),
        }),
    );
  });

export default mailBatchApplyManagedMessages;
