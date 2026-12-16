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
  IdentityParams,
  UpdateIdentityInput,
  MailIdentitySchema,
  describeMailRoute,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateIdentity: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/me/mail/accounts/:accountId/identities/:identityId',
      authentication.required(),
      requireSignInSession(),
      mailJsonBodyLimit,
      describeMailRoute(
        'session',
        'mailUpdateIdentity',
        'Change the display name of a sending address',
        { '200': dataResponse(MailIdentitySchema) },
        {
          errors: {
            400: 'The account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
            413: true,
          },
        },
      ),
      apiValidator('param', IdentityParams),
      apiValidator('json', UpdateIdentityInput),
      async (context) => {
        const { accountId, identityId } = context.req.valid('param');
        return context.json({
          data: await mail.updateIdentity(operationContext(context), {
            accountId,
            identityId,
            displayName: context.req.valid('json').displayName,
          }),
        });
      },
    );
  });

export default mailUpdateIdentity;
