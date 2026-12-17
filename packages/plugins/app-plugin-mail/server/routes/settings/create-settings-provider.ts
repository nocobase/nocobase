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
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  MAIL_ACCESS,
  CreateSettingsProviderInput,
  MailSettingsProviderChangeSchema,
  createMailSettingsProvider,
  readMailSettingsProvider,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailSettingsError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCreateSettingsProvider: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const authentication = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsConfigure;

    return new Hono().onError(handleMailSettingsError(app.config)).post(
      '/mail/settings/providers',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailCreateSettingsProvider',
        'Add a mail Provider',
        { '201': dataResponse(MailSettingsProviderChangeSchema) },
        {
          description:
            'Saves a Gmail, Microsoft 365 or IMAP/SMTP Provider in the configuration store under `name`, generated when left out; members can connect accounts through it at once. `takesEffect` tells whether the saved values are in use.',
          errors: {
            400: 'A setting is not valid (`CONFIG_INVALID`), the deployment locks Providers (`CONFIG_PATH_NOT_WRITABLE`), the application has no configuration store (`CONFIG_STORE_DISABLED`) or cannot seal secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
            409: 'The name is taken (`MAIL_PROVIDER_NAME_TAKEN`) or someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          },
        },
      ),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('json', CreateSettingsProviderInput),
      async (context) => {
        const { name, change } = await createMailSettingsProvider(
          app,
          context.req.valid('json'),
          operationContext(context).actorId,
        );
        return context.json(
          {
            data: {
              ...(await readMailSettingsProvider(app, context, name)),
              ...change,
            },
          },
          201,
        );
      },
    );
  });

export default mailCreateSettingsProvider;
