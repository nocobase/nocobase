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
  LabelParams,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteLabel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .delete(
        '/mail/labels/:labelId',
        authentication.required(),
        authorization.middleware(),
        requireMailAccess(access),
        describeMailRoute(
          access,
          'mailDeleteLabel',
          'Delete a label',
          { '204': emptyResponse() },
          { errors: { 404: true } },
        ),
        apiValidator('param', LabelParams),
        async (context) => {
          await mail.deleteLabel(
            operationContext(context),
            context.req.valid('param').labelId,
          );
          return context.body(null, 204);
        },
      );
  });

export default mailDeleteLabel;
