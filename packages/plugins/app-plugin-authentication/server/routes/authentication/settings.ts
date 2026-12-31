import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  credentialRouteSecurity,
  authenticationSettingsServiceToken,
  AuthenticationSettingsSchema,
  canConfigureAuthenticationSettings,
  requireAuthenticationSettings,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authenticationGetSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);
    const settings = container.resolve(authenticationSettingsServiceToken);
    return new Hono().get(
      '/authentication/settings',
      auth.required({ scopedKeys: true }),
      requireAuthenticationSettings(container),
      describeRoute({
        ...cliRoute({ action: `${AUTHENTICATION_SETTINGS_ID}/read` }),
        operationId: 'authenticationGetSettings',
        summary: 'Read the sign-in and authentication settings',
        description: `Returns the effective sign-in, registration, password, password reset and session settings, where each comes from (an environment variable, \`config.yml\`, code or a default) and the problems an administrator should fix. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` permission. Never returns a secret, a signing key, a client secret or a mail credential. \`configuration\` tells whether the caller may change the settings marked \`editable\` with \`PATCH /api/authentication/settings\`.`,
        tags: ['Authentication'],
        security: credentialRouteSecurity,
        responses: {
          200: dataResponse(
            AuthenticationSettingsSchema,
            'The effective authentication settings.',
          ),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await settings.read({
            canConfigure: await canConfigureAuthenticationSettings(context),
          }),
        }),
    );
  });

export default authenticationGetSettings;
