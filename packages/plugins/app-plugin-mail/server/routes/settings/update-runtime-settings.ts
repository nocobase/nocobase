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
  UpdateRuntimeSettingsInput,
  MailRuntimeSettingsSchema,
  updateMailRuntimeSettings,
  readMailSettingsOverview,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailSettingsError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailUpdateRuntimeSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const authentication = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsManage;

    return new Hono().onError(handleMailSettingsError(app.config)).patch(
      '/mail/settings/runtime',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailUpdateRuntimeSettings',
        'Change the Mail runtime settings',
        { '200': dataResponse(MailRuntimeSettingsSchema) },
        {
          description:
            'Saves the synchronization interval, batch size, log retention, the page shown after authorization and the push address and secret, which apply at once. `null` removes a saved value, returning to the one the deployment or the defaults give.',
          errors: {
            400: 'A value is not valid (`CONFIG_INVALID`) or the application has no configuration store (`CONFIG_STORE_DISABLED`).',
            409: 'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
          },
        },
      ),
      // The configuration records the change itself, without values.
      describeAudit(false),
      apiValidator('json', UpdateRuntimeSettingsInput),
      async (context) => {
        await updateMailRuntimeSettings(
          app,
          context.req.valid('json'),
          operationContext(context).actorId,
        );
        return context.json({
          data: (await readMailSettingsOverview(app, context)).runtime,
        });
      },
    );
  });

export default mailUpdateRuntimeSettings;
