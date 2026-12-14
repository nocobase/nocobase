import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  ConfigurationHealthSchema,
  authorizationToken,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
  storedGrantIssues,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationGetConfigurationHealth: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/inspector/health',
      requireAuthorization(container),

      inspectorGuard,
      describeRoute({
        tags,
        summary: 'Check the authorization configuration',
        operationId: 'authorizationGetConfigurationHealth',
        description:
          'Stored grants that no longer apply and registered resources placed in no workspace section, as start-up reports them. Requires an unrestricted role.',
        responses: {
          200: dataResponse(ConfigurationHealthSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const unplaced = host.resourceTypes.list().flatMap((type) =>
          host.ui.defaultSectionOf(type.type) === undefined || !type.items
            ? []
            : type.items
                .list()
                .filter(
                  (item) =>
                    !host.ui.placementOf({ type: type.type, id: item.id }),
                )
                .map((item) => ({ type: type.type, id: item.id })),
        );
        const storedGrants = (await storedGrantIssues(host)).map(
          ({ message: _message, ...issue }) => issue,
        );
        return context.json({ data: { storedGrants, unplaced } });
      },
    );
  });

export default authorizationGetConfigurationHealth;
