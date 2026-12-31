import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  RuleSchema,
  getRules,
  RESTRICTION_RULES_SETTINGS,
} from '@nocobase/app-plugin-authz-restriction-rules/server/route-kit';
import {
  cliRoute,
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
  requireRuleAccess,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationListRestrictionRules: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/restrictionRules',
      requireRuleAccess(container, RESTRICTION_RULES_SETTINGS, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${RESTRICTION_RULES_SETTINGS}/view` }),
        tags,
        summary: 'List restriction rules',
        operationId: 'authorizationListRestrictionRules',
        description:
          'Every restriction rule. A bounded configuration list: it is not paged. Requires `resource:authorization.restrictionRules` `view`.',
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

export default authorizationListRestrictionRules;
