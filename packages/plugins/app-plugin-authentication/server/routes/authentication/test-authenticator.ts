import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  AUTHENTICATOR_TEST_AUDIT,
  AuthenticatorTestOutcomeSchema,
  AuthenticatorTestParamsSchema,
  AuthenticatorTestSchema,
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

const authenticationTestAuthenticator: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const auth = container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return (
      new Hono()
        // A refusal of the configuration, such as of a setting the type does not have, in the standard body.
        .onError(async (error, context) =>
          apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
        )
        .post(
          '/authentication/settings/authenticators/:name/test',
          auth.required(),
          requireBrowserSession(auth),
          requireAuthenticationSettings(container),
          requireAuthenticationSettingsConfigure(container),
          async (context, next) => {
            try {
              await authenticators.admitTest(
                requestText(context),
                context.get('auth')!.user.id,
              );
            } catch (error) {
              context.header('Retry-After', '60');
              throw error;
            }
            await next();
          },
          describeAudit(AUTHENTICATOR_TEST_AUDIT),
          describeRoute({
            ...cliRoute(false),
            operationId: 'authenticationTestAuthenticator',
            summary: 'Test the connection of an authenticator',
            description: `Tries the connection with the settings given over the saved ones, so a form can be tested before it is saved; a secret left out is the saved one, unless the draft leads to another server: that answers \`ok: false\` with the code \`SECRET_REQUIRED\`. A failed connection is a \`200\` with \`ok: false\`. Signs nobody in. A person may run ten tests a minute, and each is recorded in the audit log without the settings. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` and \`configure\` permissions.`,
            tags: ['Authentication'],
            // A person's browser session only, whatever the settings resource allows: no API key or issued credential.
            security: [{ cookieAuth: [] }],
            responses: {
              200: dataResponse(
                AuthenticatorTestOutcomeSchema,
                'Whether the connection works.',
              ),
              ...apiErrorResponses,
              400: apiErrorResponse(
                400,
                'The type has no connection test (`AUTHENTICATION_AUTHENTICATOR_TEST_UNSUPPORTED`), or a setting is invalid.',
              ),
              404: apiErrorResponse(
                404,
                'No authenticator has this name, and no `type` is given (`AUTHENTICATION_AUTHENTICATOR_NOT_FOUND`).',
              ),
              429: apiErrorResponse(
                429,
                'More tests than the per-minute limit (`AUTHENTICATION_AUTHENTICATOR_TEST_LIMITED`); retry after `Retry-After` seconds.',
              ),
            },
          }),
          apiValidator('param', AuthenticatorTestParamsSchema),
          apiValidator('json', AuthenticatorTestSchema),
          async (context) =>
            context.json({
              data: await authenticators.test(
                requestText(context),
                context.req.valid('param').name,
                context.req.valid('json'),
              ),
            }),
        )
    );
  });

export default authenticationTestAuthenticator;
