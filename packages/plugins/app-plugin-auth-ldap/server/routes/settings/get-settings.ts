import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import {
  AUTH_LDAP_TAGS,
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authLdapServiceToken,
  handleAuthLdapRouteError,
  LdapSettingsSchema,
  requireAuthenticationSettings,
} from '@nocobase/app-plugin-auth-ldap/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authLdapGetSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);
    return new Hono().onError(handleAuthLdapRouteError).get(
      '/authLdap/settings',
      auth.required({ scopedKeys: true }),
      requireAuthenticationSettings(container),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${AUTHENTICATION_SETTINGS_ID}/read` }),
        operationId: 'authLdapGetSettings',
        summary: 'Read the LDAP sign-in settings',
        description: `Returns the effective \`ldap\` configuration with every default applied, whether the sign-in endpoint is installed, and the problems to fix as codes. Server URLs show only scheme, host and port, and the bind password is never returned, only whether it is set. Requires the \`settings:${AUTHENTICATION_SETTINGS_ID}\` \`read\` permission, like the Authentication settings page.`,
        tags: AUTH_LDAP_TAGS,
        responses: {
          200: dataResponse(LdapSettingsSchema, 'The LDAP sign-in settings.'),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({
          data: await container.resolve(authLdapServiceToken).view(),
        }),
    );
  });

export default authLdapGetSettings;
