import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  MAIL_ACCESS,
  SettingsProviderParams,
  UpdateSettingsProviderInput,
  MailSettingsProviderChangeSchema,
  updateMailSettingsProvider,
  readMailSettingsProvider,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailSettingsError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateSettingsProvider: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const authentication = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsConfigure;

    return new Hono().onError(handleMailSettingsError(app.config)).patch(
      '/mail/settings/providers/:providerName',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailUpdateSettingsProvider',
        'Change a mail Provider',
        { '200': dataResponse(MailSettingsProviderChangeSchema) },
        {
          description:
            'Changes the given fields of a Provider and leaves the others as they are: `null` removes the saved value of an optional field, returning to the one config.yml gives if there is one, and a `clientSecret` left out is kept. Changes to a Provider from config.yml are saved over it without editing the file. `enabled: false` stops its accounts from synchronizing and sending. `takesEffect` tells whether the saved values are in use: with `shadowed`, the environment variables listed there still win.',
          errors: {
            400: 'Connected accounts prevent changes to IMAP or SMTP server settings (`MAIL_PROVIDER_IN_USE`). A setting is not valid for its type (`CONFIG_INVALID`) or the deployment locks it (`CONFIG_PATH_NOT_WRITABLE`), the application has no configuration store (`CONFIG_STORE_DISABLED`) or cannot seal secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
            404: true,
            409: 'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          },
        },
      ),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('param', SettingsProviderParams),
      apiValidator('json', UpdateSettingsProviderInput),
      async (context) => {
        const { providerName } = context.req.valid('param');
        const change = await updateMailSettingsProvider(
          app,
          providerName,
          context.req.valid('json'),
          operationContext(context).actorId,
        );
        return context.json({
          data: {
            ...(await readMailSettingsProvider(app, context, providerName)),
            ...change,
          },
        });
      },
    );
  });

export default mailUpdateSettingsProvider;
