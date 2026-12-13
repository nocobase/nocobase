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
  TemplateParams,
  UpdateTemplateInput,
  MailTemplateSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateTemplate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/templates/:templateId',
      authentication.required(),
      requireSignInSession(),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailUpdateTemplate',
        'Update a template',
        { '200': dataResponse(MailTemplateSchema) },
        {
          description: 'Omitted fields keep their stored values.',
          errors: {
            404: true,
            409: 'Another template of the caller already has this name (`MAIL_TEMPLATE_ALREADY_EXISTS`).',
            413: true,
          },
        },
      ),
      apiValidator('param', TemplateParams),
      apiValidator('json', UpdateTemplateInput),
      async (context) =>
        context.json({
          data: await mail.updateTemplate(operationContext(context), {
            ...context.req.valid('json'),
            id: context.req.valid('param').templateId,
          }),
        }),
    );
  });

export default mailUpdateTemplate;
