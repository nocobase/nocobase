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
  displayedPlacement,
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
          'Stored grants that no longer apply, as start-up reports them, and registered resources with actions that the catalogue lists in no section. Requires an unrestricted role.',
        responses: {
          200: dataResponse(ConfigurationHealthSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        // What the catalogue lists nowhere, so no tab can show it: registered items with actions that neither a
        // placement nor their type's default section puts in a section. Pages are listed from the routes and data
        // tables underneath in the low-level view, so neither counts.
        const unplaced = host.resourceTypes.list().flatMap((type) =>
          type.type === 'page' ||
          type.type === 'database.collection' ||
          !type.items
            ? []
            : type.items
                .list()
                .filter(
                  (item) =>
                    item.actions.length > 0 &&
                    displayedPlacement(host, type.type, item.id).section ===
                      undefined,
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
