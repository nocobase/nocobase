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
  LabelParams,
  UpdateLabelInput,
  MailLabelSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateLabel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/labels/:labelId',
      authentication.required(),
      requireSignInSession(),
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
