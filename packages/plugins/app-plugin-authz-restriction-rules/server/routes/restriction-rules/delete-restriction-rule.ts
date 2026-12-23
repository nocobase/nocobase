import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { z } from 'zod';
import { actionAccess } from '@nocobase/authorization/core';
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
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  emptyResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  submitSettingsMutation,
  AUTHORIZATION_API_TAGS as tags,
  RuleParams,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
  settingsSubmission,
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
      requireRuleAccess(container, RESTRICTION_RULES_SETTINGS, 'delete'),

      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('deleteRule'),
        action: 'delete',
        resource: `resource:${RESTRICTION_RULES_SETTINGS}`,
        target: (context) => ({
          collection: auditCollection,
          key: context.req.param('key'),
        }),
      }),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${RESTRICTION_RULES_SETTINGS}/delete` }),
        tags,
        summary: 'Delete a restriction rule',
        operationId: 'authorizationDeleteRestrictionRule',
        description:
          'Requires `resource:authorization.restrictionRules` `delete`.',
        responses: {
          204: emptyResponse('The rule was deleted.'),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'The rule does not exist (`RULE_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      apiValidator('param', RuleParams),
      async (context) => {
        const { key } = context.req.valid('param');
        await submitSettingsMutation(
          { key },
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            await requireExisting(bound, key);
            await bound.delete(key);
            return null;
          },
          () =>
            context.var.authz.require(
              actionAccess(RESTRICTION_RULES_SETTINGS, 'view'),
            ),
        );
        return context.body(null, 204);
      },
    );
  });

export default authorizationDeleteRestrictionRule;
