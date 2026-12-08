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
  MAIL_ACCESS,
  IdentityParams,
  UpdateIdentityInput,
  MailIdentitySchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateIdentity: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.workspace;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).patch(
      '/mail/accounts/:accountId/identities/:identityId',
      authentication.required(),
      authorization.middleware(),
      mailJsonBodyLimit,
      requireMailAccess(access),
      describeMailRoute(
        access,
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
