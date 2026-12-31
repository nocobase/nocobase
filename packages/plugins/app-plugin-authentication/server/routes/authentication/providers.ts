import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  authenticationToken,
  authenticationSettingsServiceToken,
  authenticatorAdministrationToken,
  AuthenticationProviderSchema,
  AuthenticationProvidersMetaSchema,
  requestText,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  apiErrorResponses,
  cliRoute,
  listResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authenticationListProviders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);

    const settings = container.resolve(authenticationSettingsServiceToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return new Hono().get(
      '/authentication/providers',
      auth.required(),
      describeRoute({
        ...cliRoute(false),
        operationId: 'authenticationListProviders',
        summary: 'List the sign-in providers a person can link',
        description:
          'Lists fully configured, visible single sign-on and social providers by id, name and type, so a signed-in person can link one to their account through Better Auth. A provider an authenticator configures also has the type of that authenticator and the name the sign-in page shows, in the request language. `meta.authenticators` names the authenticators in use, some of which a person sets up for their account. A bounded configuration list, not paged.',
        tags: ['Authentication'],
        responses: {
          200: listResponse(
            AuthenticationProviderSchema,
            AuthenticationProvidersMetaSchema,
          ),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const text = requestText(context);
        const providers = await settings.providers();
        const managed = authenticators.providers(text);
        return context.json({
          data: providers.map((provider) => ({
            ...provider,
            ...managed.get(provider.id),
          })),
          meta: {
            total: providers.length,
            authenticators: authenticators.active(text),
          },
        });
      },
    );
  });

export default authenticationListProviders;
