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
  SaveLabelInput,
  MailLabelSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateLabel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/labels',
      authentication.required(),
      requireSignInSession(),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailCreateLabel',
        'Create a label',
        { '201': dataResponse(MailLabelSchema) },
        {
          errors: { 409: 'A label with this name already exists.', 413: true },
        },
      ),
      apiValidator('json', SaveLabelInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json(
          {
            data: await mail.createLabel(operationContext(context), {
              name: input.name,
              color: input.color,
            }),
          },
          201,
        );
      },
    );
  });

export default mailCreateLabel;
