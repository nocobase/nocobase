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
  SaveTemplateInput,
  MailTemplateSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateTemplate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/me/mail/templates',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailCreateTemplate',
        'Create a template',
        { '201': dataResponse(MailTemplateSchema) },
        {
          errors: {
            409: 'The caller already has a template with this name (`MAIL_TEMPLATE_ALREADY_EXISTS`).',
            413: true,
          },
        },
      ),
      apiValidator('json', SaveTemplateInput),
      async (context) => {
        const input = context.req.valid('json');
        return context.json(
          {
            data: await mail.saveTemplate(operationContext(context), {
              name: input.name,
              subject: input.subject ?? '',
              text: input.text,
              html: input.html,
            }),
          },
          201,
        );
      },
    );
  });

export default mailCreateTemplate;
