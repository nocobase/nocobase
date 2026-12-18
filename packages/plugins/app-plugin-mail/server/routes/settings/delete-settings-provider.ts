import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  emptyResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  MAIL_ACCESS,
  SettingsProviderParams,
  DeleteSettingsProviderQuery,
  deleteMailSettingsProvider,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailSettingsError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailDeleteSettingsProvider: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const authentication = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsConfigure;

    return new Hono().onError(handleMailSettingsError(app.config)).delete(
      '/mail/settings/providers/:providerName',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailDeleteSettingsProvider',
        'Delete a mail Provider',
        { '204': emptyResponse() },
        {
          description:
            'Removes a Provider saved at runtime that no account uses.',
          errors: {
            400: 'The deployment configures the Provider, so it can only be disabled (`MAIL_PROVIDER_NOT_DELETABLE`), or locks it (`CONFIG_PATH_NOT_WRITABLE`), or accounts are still connected through it (`MAIL_PROVIDER_IN_USE`).',
            404: true,
            409: 'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          },
        },
      ),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('param', SettingsProviderParams),
      apiValidator('query', DeleteSettingsProviderQuery),
      async (context) => {
        await deleteMailSettingsProvider(
          app,
          context.req.valid('param').providerName,
          operationContext(context),
          context.req.valid('query').revision,
        );
        return context.body(null, 204);
      },
    );
  });

export default mailDeleteSettingsProvider;
