import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  TemplateParams,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  MAIL_ACCESS,
  requireMailAccess,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteTemplate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .delete(
        '/me/mail/templates/:templateId',
        authentication.required(),
        requireSignInSession(),
        authorization.middleware(),
        requireMailAccess(MAIL_ACCESS.workspace),
        describeMailRoute(
          'session',
          'mailDeleteTemplate',
          'Delete a template',
          { '204': emptyResponse() },
          { errors: { 404: true } },
        ),
        apiValidator('param', TemplateParams),
        async (context) => {
          await mail.deleteTemplate(
            operationContext(context),
            context.req.valid('param').templateId,
          );
          return context.body(null, 204);
        },
      );
  });

export default mailDeleteTemplate;
