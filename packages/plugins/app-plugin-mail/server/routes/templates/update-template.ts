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
  TemplateParams,
  UpdateTemplateInput,
  MailTemplateSchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateTemplate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/templates/:templateId',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(MAIL_ACCESS.workspace),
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
