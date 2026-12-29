import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  AuthenticatorChangeSchema,
  AuthenticatorParamsSchema,
  AuthenticatorUpdateSchema,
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

const authenticationUpdateAuthenticator: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const auth = container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return (
      new Hono()
        // A refusal of the configuration (a stale revision, an invalid value, a locked setting) in the standard body.
        .onError(async (error, context) =>
          apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
        )
        .patch(
          '/authentication/settings/authenticators/:name',
          auth.required(),
          requireBrowserSession(auth),
          requireAuthenticationSettings(container),
          requireAuthenticationSettingsConfigure(container),
          describeRoute({
            ...cliRoute(false),
            operationId: 'authenticationUpdateAuthenticator',
            summary: 'Change, turn on or turn off an authenticator',
            description: `Changes only the fields given. A secret that is empty or left out keeps the saved one, which an address on another server does not allow, and \`null\` removes the saved value, back to what the deployment gives. \`restore: true\` removes every saved value. The result is checked before it is saved. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` and \`configure\` permissions.`,
            tags: ['Authentication'],
            // A person's browser session only, whatever the settings resource allows: no API key or issued credential.
            security: [{ cookieAuth: [] }],
            responses: {
              200: dataResponse(
                AuthenticatorChangeSchema,
                'What the change did.',
              ),
              ...apiErrorResponses,
              400: apiErrorResponse(
                400,
                'The settings do not work together or Better Auth refuses them (`CONFIG_INVALID`), the deployment locks a setting (`CONFIG_PATH_NOT_WRITABLE`), the application cannot save settings (`CONFIG_STORE_DISABLED`, `AUTHENTICATION_SETTINGS_READ_ONLY`) or secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`), a setting that decides which account a person is changes while accounts are linked or a sync source uses the authenticator and `confirmIdentityChange` is not set (`AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED`, with `metadata.linkedAccountCount`, `metadata.fields` and `metadata.usedBy`, the sync sources), an address changes to another server without its secret being entered again (`AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED`, with `metadata.fields`), there is no deployed definition to restore (`AUTHENTICATION_AUTHENTICATOR_NOT_RESTORABLE`), or the change would turn off the last way to sign in (`AUTHENTICATION_LAST_SIGN_IN_METHOD`).',
              ),
              404: apiErrorResponse(
                404,
                'No authenticator has this name (`AUTHENTICATION_AUTHENTICATOR_NOT_FOUND`).',
              ),
              409: apiErrorResponse(
                409,
                'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`); read it again and resubmit.',
              ),
            },
          }),
          // The configuration records the change itself, without values.
          describeAudit(false),
          apiValidator('param', AuthenticatorParamsSchema),
          apiValidator('json', AuthenticatorUpdateSchema),
          async (context) =>
            context.json({
              data: await authenticators.update(
                requestText(context),
                context.req.valid('param').name,
                context.req.valid('json'),
                context.get('auth')!.user.id,
              ),
            }),
        )
    );
  });

export default authenticationUpdateAuthenticator;
