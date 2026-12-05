import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationSettingsAccessToken,
  authenticationToken,
} from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

import { authLdapServiceToken } from '../tokens.js';
import {
  LdapConnectionTestInputSchema,
  LdapConnectionTestResultSchema,
  LdapSettingsSchema,
} from './schemas.js';

const TAGS = ['AuthLdap'];
const PERMISSION = `Requires the \`settings:${AUTHENTICATION_SETTINGS_ID}\` \`read\` permission, like the Authentication settings page.`;

/**
 * The administrator's view of LDAP sign-in: the effective settings and a connection test. Both sit behind the same
 * permission as `GET /api/authentication/settings`; the settings change only through configuration.
 */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const router = new Hono();
    const auth = app.container.resolve(authenticationToken);
    const service = () => app.container.resolve(authLdapServiceToken);
    let access: MiddlewareHandler | undefined;
    // The authorization plugin binds the check; without it nobody may read the settings.
    const settingsAccess: MiddlewareHandler = async (context, next) => {
      access ??= app.container.has(authenticationSettingsAccessToken)
        ? app.container.resolve(authenticationSettingsAccessToken)
        : denyAll;
      return access(context, next);
    };

    router.get(
      '/authLdap/settings',
      auth.required(),
      settingsAccess,
      describeRoute({
        ...cliRoute(false),
        operationId: 'authLdapGetSettings',
        summary: 'Read the LDAP sign-in settings',
        description: `Returns the effective \`ldap\` configuration with every default applied and the problems to fix. The bind password is never returned, only whether it is set. ${PERMISSION}`,
        tags: TAGS,
        responses: {
          200: dataResponse(LdapSettingsSchema, 'The LDAP sign-in settings.'),
          ...apiErrorResponses,
        },
      }),
      (context) => context.json({ data: service().view() }),
    );

    router.post(
      '/authLdap/connection/test',
      auth.required(),
      settingsAccess,
      describeRoute({
        ...cliRoute(false),
        operationId: 'authLdapTestConnection',
        summary: 'Test the connection to the LDAP directory',
        description: `Resolves the host names, connects with the configured TLS, binds the service account, reads the user search base and, when \`username\` is given, finds that user with the search filter. Stops at the first step that fails and reports each step. Signs nobody in and never returns the bind password. ${PERMISSION}`,
        tags: TAGS,
        responses: {
          200: dataResponse(
            LdapConnectionTestResultSchema,
            'Each step of the test, in order.',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', LdapConnectionTestInputSchema),
      async (context) => {
        const { username } = context.req.valid('json');
        return context.json({
          data: await service().testConnection(username || undefined),
        });
      },
    );
    return router;
  });

const denyAll: MiddlewareHandler = () => {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'AUTH_LDAP_SETTINGS_FORBIDDEN',
    domain: 'authLdap',
    message: 'Reading the LDAP settings requires the authorization plugin.',
  });
};

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];

export default routes;
