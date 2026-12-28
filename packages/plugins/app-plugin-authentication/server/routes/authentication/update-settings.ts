import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  credentialRouteSecurity,
  authenticationSettingsServiceToken,
  AuthenticationSettingsSavedSchema,
  AuthenticationSettingsUpdateSchema,
  requestText,
  requireAuthenticationSettings,
  requireAuthenticationSettingsConfigure,
  updateAuthenticationSettings,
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

const authenticationUpdateSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const auth = container.resolve(authenticationToken);
    const settings = container.resolve(authenticationSettingsServiceToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return (
      new Hono()
        // A refusal of the configuration (a stale revision, an invalid value, a locked setting) in the standard body.
        .onError(async (error, context) =>
          apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
        )
        .patch(
          '/authentication/settings',
          auth.required({ scopedKeys: true }),
          requireAuthenticationSettings(container),
          requireAuthenticationSettingsConfigure(container),
          describeRoute({
            security: credentialRouteSecurity,
            ...cliRoute({
              action: `${AUTHENTICATION_SETTINGS_ID}/configure`,
              requiresAll: [`${AUTHENTICATION_SETTINGS_ID}/read`],
            }),
            operationId: 'authenticationUpdateSettings',
            summary:
              'Change the password sign-in, registration and session settings',
            description: `Saves the password sign-in, registration, password, password reset, session and rate limit settings that \`GET /api/authentication/settings\` marks \`editable\`, as values over the deployment's. Only the fields given change, and they apply to new requests at once. \`passwordResetMailer: null\` returns to the mailer the deployment or the defaults select. \`invitationMailer\` saves \`users.invitations.mailer\` in the same update, and \`null\` likewise returns to the default. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` and \`configure\` permissions. \`change.takesEffect\` is \`shadowed\` while an environment variable keeps a value in use.`,
            tags: ['Authentication'],
            responses: {
              200: dataResponse(
                AuthenticationSettingsSavedSchema,
                'The settings after the change, and what it changed.',
              ),
              ...apiErrorResponses,
              400: apiErrorResponse(
                400,
                'A value is not valid (`CONFIG_INVALID`), the deployment locks a setting (`CONFIG_PATH_NOT_WRITABLE`), the application cannot save settings (`CONFIG_STORE_DISABLED`, `AUTHENTICATION_SETTINGS_READ_ONLY`), or `passwordSignIn: false` would leave nobody a way to sign in (`AUTHENTICATION_LAST_SIGN_IN_METHOD`).',
              ),
              409: apiErrorResponse(
                409,
                'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`); read it again and resubmit.',
              ),
            },
          }),
          // The configuration records the change itself, without values.
          describeAudit(false),
          apiValidator('json', AuthenticationSettingsUpdateSchema),
          async (context) => {
            const change = await updateAuthenticationSettings(
              config,
              context.req.valid('json'),
              context.get('auth')!.user.id,
              {
                text: requestText(context),
                hasOtherSignInMethod: () =>
                  authenticators.hasOtherSignInMethod(),
              },
            );
            return context.json({
              data: {
                settings: await settings.read({ canConfigure: true }),
                change,
              },
            });
          },
        )
    );
  });

export default authenticationUpdateSettings;
