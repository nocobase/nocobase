import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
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
  LabelParams,
  describeMailRoute,
  operationContext,
  handleMailApiError,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteLabel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono()
      .onError(handleMailApiError)
      .delete(
        '/me/mail/labels/:labelId',
        authentication.required(),
        requireSignInSession(),
        describeMailRoute(
          'session',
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
