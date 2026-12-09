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
  MAIL_ACCESS,
  TemplateParams,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteTemplate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .delete(
        '/mail/templates/:templateId',
        authentication.required(),
        authorization.middleware(),
        requireMailAccess(access),
        describeMailRoute(
          access,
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
