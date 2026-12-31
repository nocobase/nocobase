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
  LabelParams,
  UpdateLabelInput,
  MailLabelSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateLabel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/labels/:labelId',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailUpdateLabel',
        'Update a label',
        { '200': dataResponse(MailLabelSchema) },
        {
          description: 'Omitted fields keep their stored values.',
          errors: {
            404: true,
            409: 'Another label already has this name.',
            413: true,
          },
        },
      ),
      apiValidator('param', LabelParams),
      apiValidator('json', UpdateLabelInput),
      async (context) =>
        context.json({
          data: await mail.updateLabel(operationContext(context), {
            ...context.req.valid('json'),
            id: context.req.valid('param').labelId,
          }),
        }),
    );
  });

export default mailUpdateLabel;
