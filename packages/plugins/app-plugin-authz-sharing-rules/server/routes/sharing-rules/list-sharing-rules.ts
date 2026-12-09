import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  RuleSchema,
  getRules,
  SHARING_RULES_SETTINGS,
} from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import {
  apiErrorResponses,
  describeRoute,
  listResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  TotalMetaSchema,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationListSharingRules: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/sharingRules',
      requireAuthorization(container),

      settingsGuard(SHARING_RULES_SETTINGS, 'read'),
      describeRoute({
        tags,
        summary: 'List sharing rules',
        operationId: 'authorizationListSharingRules',
        description:
          'Every sharing rule. A bounded configuration list: it is not paged. Requires `settings:authorization.sharing-rules` `read`.',
        responses: {
          200: listResponse(RuleSchema, TotalMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const rules = await api.list();
        return context.json({ data: rules, meta: { total: rules.length } });
      },
    );
  });

export default authorizationListSharingRules;
