import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  AUTHENTICATION_SETTINGS_ID,
  authenticationToken,
  authenticatorAdministrationToken,
  AuthenticatorListMetaSchema,
  AuthenticatorSchema,
  canConfigureAuthenticationSettings,
  requestText,
  requireAuthenticationSettings,
  requireBrowserSession,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authenticationListAuthenticators: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return new Hono().get(
      '/authentication/settings/authenticators',
      auth.required(),
      requireBrowserSession(auth),
      requireAuthenticationSettings(container),
      describeRoute({
        ...cliRoute(false),
        operationId: 'authenticationListAuthenticators',
        summary: 'List the authenticators and their types',
        description: `Returns every entry of \`auth.authenticators\` with its state, where it is defined, its settings without secrets, the values to register with the identity provider, how many accounts are linked and which settings name it. \`meta.authenticatorTypes\` describes the types and the fields of their forms. A bounded configuration list, not paged. Requires the \`resource:${AUTHENTICATION_SETTINGS_ID}\` \`read\` permission.`,
        tags: ['Authentication'],
        // A person's browser session only, whatever the settings resource allows: no API key or issued credential.
        security: [{ cookieAuth: [] }],
        responses: {
          200: listResponse(AuthenticatorSchema, AuthenticatorListMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json(
          await authenticators.list(requestText(context), {
            canConfigure: await canConfigureAuthenticationSettings(context),
          }),
        ),
    );
  });

export default authenticationListAuthenticators;
