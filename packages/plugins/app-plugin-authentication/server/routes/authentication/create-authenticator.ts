import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  AuthenticatorChangeSchema,
  AuthenticatorCreateSchema,
  requestText,
  requireAuthenticationSettings,
  requireBrowserSession,
  requireAuthenticationSettingsConfigure,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const authenticationCreateAuthenticator: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const auth = container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return (
      new Hono()
        // A refusal of the configuration (a stale revision, an invalid value, a locked setting) in the standard body.
        .onError(async (error, context) =>
          apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
        )
        .post(
          '/authentication/settings/authenticators',
          auth.required(),
          requireBrowserSession(auth),
          requireAuthenticationSettings(container),
          requireAuthenticationSettingsConfigure(container),
          describeRoute({
            ...cliRoute(false),
            operationId: 'authenticationCreateAuthenticator',
            summary: 'Add an authenticator',
            description: `Checks the authenticator as the running application would use it, then saves it, so nothing is saved when it is refused. It applies to the next request on every instance. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` and \`configure\` permissions.`,
            tags: ['Authentication'],
            // A person's browser session only, whatever the settings resource allows: no API key or issued credential.
            security: [{ cookieAuth: [] }],
            responses: {
              201: dataResponse(
                AuthenticatorChangeSchema,
                'What the change did.',
              ),
              ...apiErrorResponses,
              400: apiErrorResponse(
                400,
                'The settings do not work together or Better Auth refuses them (`CONFIG_INVALID`), the deployment locks a setting (`CONFIG_PATH_NOT_WRITABLE`), the application cannot save settings (`CONFIG_STORE_DISABLED`, `AUTHENTICATION_SETTINGS_READ_ONLY`) or secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`), the type is unknown (`AUTHENTICATION_AUTHENTICATOR_TYPE_UNKNOWN`), or it allows one authenticator and there is one (`AUTHENTICATION_AUTHENTICATOR_SINGLETON_EXISTS`).',
              ),
              409: apiErrorResponse(
                409,
                'The name is taken (`AUTHENTICATION_AUTHENTICATOR_NAME_TAKEN`), or someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
              ),
            },
          }),
          // The configuration records the change itself, without values.
          describeAudit(false),
          apiValidator('json', AuthenticatorCreateSchema),
          async (context) =>
            context.json(
              {
                data: await authenticators.create(
                  requestText(context),
                  context.req.valid('json'),
                  context.get('auth')!.user.id,
                ),
              },
              201,
            ),
        )
    );
  });

export default authenticationCreateAuthenticator;
