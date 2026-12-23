import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { actionAccess } from '@nocobase/authorization/core';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  RuleSchema,
  checkRule,
  requireExisting,
  getRules,
  translateDefaultAccessError,
  DEFAULT_ACCESS_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import {
  AUTHORIZATION_API_TAGS as tags,
  assertRuleKeyAvailable,
  validateRuleFields,
  DataScopeRulePatchBody,
  rethrowRuleConflict,
  submitSettingsMutation,
  RuleParams,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
  settingsSubmission,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationUpdateDefaultAccessRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono()
      .onError(settingsRouteError(translateDefaultAccessError))
      .patch(
        '/authorization/defaultAccess/:key',
        requireRuleAccess(container, DEFAULT_ACCESS_SETTINGS, 'edit'),
        settingsSubmission(container),
        describeAudit({
          operationName: auditOperationName('updateRule'),
          action: 'update',
          resource: `resource:${DEFAULT_ACCESS_SETTINGS}`,
          target: (context) => ({
            collection: auditCollection,
            key: context.req.param('key'),
          }),
          resolveTargets: ({ response }, context) => {
            const previous = context.req.param('key');
            const key = auditRecordKey(response, 'data', 'key') ?? previous;
            return {
              source:
                previous && previous !== key
                  ? { collection: auditCollection, key: previous }
                  : undefined,
              targets: [{ collection: auditCollection, key }],
            };
          },
        }),
        describeRoute({
          security: credentialRouteSecurity,
          ...cliRoute({ action: `${DEFAULT_ACCESS_SETTINGS}/edit` }),
          tags,
          summary: 'Update a default-access rule',
          operationId: 'authorizationUpdateDefaultAccessRule',
          description:
            'Changes only the fields the body names. A changed `key` renames the rule. A resource, action, data scope or record access the registered model does not accept answers `400` with reason `INVALID_AUTHORIZATION_INPUT`. Requires `resource:authorization.defaultAccess` `edit`.',
          responses: {
            200: dataResponse(RuleSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The registered model does not accept a resource, action, data scope or record access the rule names (`INVALID_AUTHORIZATION_INPUT`).',
            ),
            404: apiErrorResponse(
              404,
              'The rule does not exist (`RULE_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'Another rule already uses the new key (`RULE_ALREADY_EXISTS`), or another default-access rule already covers this resource (`DEFAULT_ACCESS_CONFLICT`).',
            ),
          },
        }),
        apiValidator('param', RuleParams),
        apiValidator(
          'header',
          z.object({
            'idempotency-key': z
              .string()
              .optional()
              .describe(
                'Required in strict operation receipt mode; retries retain the original key and input.',
              ),
          }),
        ),
        apiValidator('json', DataScopeRulePatchBody),
        async (context) => {
          const { key } = context.req.valid('param');
          const changes = context.req.valid('json');
          const data = await submitSettingsMutation(
            changes,
            async (transaction) => {
              const bound = transaction
                ? api.withTransaction(transaction)
                : api;
              const previous = await requireExisting(bound, key);
              const rule = checkRule(host, { ...previous, ...changes });
              await validateRuleFields(host, rule);
              await assertRuleKeyAvailable(
                (next) => bound.get(next),
                rule.key,
                key,
              );
              return bound
                .update(key, rule)
                .catch(rethrowRuleConflict(rule.key));
            },
            () =>
              context.var.authz.require(
                actionAccess(DEFAULT_ACCESS_SETTINGS, 'view'),
              ),
          );
          return context.json({ data });
        },
      );
  });

export default authorizationUpdateDefaultAccessRule;
