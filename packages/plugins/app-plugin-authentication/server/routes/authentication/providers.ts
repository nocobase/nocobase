import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  authenticationToken,
  authenticationSettingsServiceToken,
  AuthenticationProviderSchema,
  AuthenticationProvidersMetaSchema,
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
    return new Hono().get(
      '/authentication/providers',
      auth.required(),
      describeRoute({
        ...cliRoute(false),
        operationId: 'authenticationListProviders',
        summary: 'List the sign-in providers a person can link',
        description:
          'Lists the single sign-on and social providers the application configures, by id and name only, so a signed-in person can link one to their account through Better Auth. A bounded configuration list, not paged.',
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
        const providers = await settings.providers();
        return context.json({
          data: providers,
          meta: { total: providers.length },
        });
      },
    );
  });

export default authenticationListProviders;
