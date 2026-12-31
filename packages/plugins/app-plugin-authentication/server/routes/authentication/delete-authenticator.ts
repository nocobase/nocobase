import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  AuthenticatorChangeSchema,
  AuthenticatorDeleteQuerySchema,
  AuthenticatorParamsSchema,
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

const authenticationDeleteAuthenticator: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const auth = container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return (
      new Hono()
        // A refusal of the configuration (a stale revision, an invalid value, a locked setting) in the standard body.
        .onError(async (error, context) =>
          apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
        )
        .delete(
          '/authentication/settings/authenticators/:name',
          auth.required(),
          requireBrowserSession(auth),
          requireAuthenticationSettings(container),
          requireAuthenticationSettingsConfigure(container),
          describeRoute({
            ...cliRoute(false),
            operationId: 'authenticationDeleteAuthenticator',
            summary: 'Delete an authenticator',
            description: `Deletes an authenticator that was added at runtime. The accounts linked through it are kept, so adding it again under the same name restores them. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` and \`configure\` permissions.`,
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
                'The deployment defines the authenticator (`AUTHENTICATION_AUTHENTICATOR_NOT_DELETABLE`; turn it off instead), another setting names it (`AUTHENTICATION_AUTHENTICATOR_IN_USE`, with `metadata.usedBy`), it is the last way to sign in (`AUTHENTICATION_LAST_SIGN_IN_METHOD`), or the application cannot save settings (`CONFIG_STORE_DISABLED`, `AUTHENTICATION_SETTINGS_READ_ONLY`).',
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
          apiValidator('query', AuthenticatorDeleteQuerySchema),
          async (context) =>
            context.json({
              data: await authenticators.remove(
                requestText(context),
                context.req.valid('param').name,
                context.req.valid('query').revision,
                context.get('auth')!.user.id,
              ),
            }),
        )
    );
  });

export default authenticationDeleteAuthenticator;
