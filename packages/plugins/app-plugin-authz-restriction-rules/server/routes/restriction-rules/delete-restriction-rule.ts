import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  requireExisting,
  getRules,
  RESTRICTION_RULES_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-restriction-rules/server/route-kit';
import { describeAudit } from '@nocobase/audit';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  RuleParams,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationDeleteRestrictionRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).delete(
      '/authorization/restrictionRules/:key',
      requireAuthorization(container),

      describeAudit({
        operationName: auditOperationName('deleteRule'),
        action: 'delete',
        resource: `settings:${RESTRICTION_RULES_SETTINGS}`,
        target: (context) => ({
          collection: auditCollection,
          key: context.req.param('key'),
        }),
      }),
      settingsGuard(RESTRICTION_RULES_SETTINGS, 'delete'),
      describeRoute({
        tags,
        summary: 'Delete a restriction rule',
        operationId: 'authorizationDeleteRestrictionRule',
        description:
          'Requires `settings:authorization.restriction-rules` `delete`.',
        responses: {
          204: emptyResponse('The rule was deleted.'),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The rule does not exist (`RULE_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', RuleParams),
      async (context) => {
        const { key } = context.req.valid('param');
        await requireExisting(api, key);
        await api.delete(key);
        return context.body(null, 204);
      },
    );
  });

export default authorizationDeleteRestrictionRule;
