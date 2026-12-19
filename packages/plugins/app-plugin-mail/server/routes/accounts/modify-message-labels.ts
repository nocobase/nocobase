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
  AccountMessageParams,
  ModifyMessageLabelsInput,
  MailMessageSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailModifyMessageLabels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/accounts/:accountId/messages/:messageId/modifyLabels',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailModifyMessageLabels',
        'Add or remove labels on a message',
        { '200': dataResponse(MailMessageSchema) },
        {
          errors: {
            400: 'The account is not active (`MAIL_ACCOUNT_INACTIVE`), or a label id names no label of the caller (`MAIL_LABEL_NOT_FOUND`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', AccountMessageParams),
      apiValidator('json', ModifyMessageLabelsInput),
      async (context) => {
        const { accountId, messageId } = context.req.valid('param');
        const input = context.req.valid('json');
        return context.json({
          data: await mail.updateMessageLabels(operationContext(context), {
            accountId,
            messageId,
            addLabelIds: input.addLabelIds,
            removeLabelIds: input.removeLabelIds,
          }),
        });
      },
    );
  });

export default mailModifyMessageLabels;
