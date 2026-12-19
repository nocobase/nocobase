import { actionAccess } from '@nocobase/authorization/core';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  RuleSchema,
  checkRule,
  getRules,
  translateDefaultAccessError,
  DEFAULT_ACCESS_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { z } from 'zod';
import {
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
  DataScopeRuleBody,
  rethrowRuleConflict,
  submitSettingsMutation,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
  settingsSubmission,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationCreateDefaultAccessRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono()
      .onError(settingsRouteError(translateDefaultAccessError))
      .post(
        '/authorization/defaultAccess',
        requireRuleAccess(container, DEFAULT_ACCESS_SETTINGS, 'create'),
        settingsSubmission(container),
        describeAudit({
          operationName: auditOperationName('createRule'),
          action: 'create',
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
          tags,
          summary: 'Create a default-access rule',
          operationId: 'authorizationCreateDefaultAccessRule',
          description:
            'A default-access rule gives every identity records for each action of one resource, in addition to its grants. A resource, action, data scope or record access the registered model does not accept answers `400` with reason `INVALID_AUTHORIZATION_INPUT`. Requires a signed-in session with `resource:authorization.defaultAccess` `create`.',
          responses: {
            201: dataResponse(RuleSchema, 'The created rule.'),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The registered model does not accept a resource, action, data scope or record access the rule names (`INVALID_AUTHORIZATION_INPUT`).',
            ),
            409: apiErrorResponse(
              409,
              'A rule with this key already exists (`RULE_ALREADY_EXISTS`), or another default-access rule already covers this resource (`DEFAULT_ACCESS_CONFLICT`).',
            ),
          },
        }),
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
        apiValidator('json', DataScopeRuleBody),
        async (context) => {
          const rule = checkRule(host, context.req.valid('json'));
          await validateRuleFields(host, rule);
          const data = await submitSettingsMutation(
            rule,
            async (transaction) => {
              const bound = transaction
                ? api.withTransaction(transaction)
                : api;
              await assertRuleKeyAvailable((key) => bound.get(key), rule.key);
              return bound.create(rule).catch(rethrowRuleConflict(rule.key));
            },
            () =>
              context.var.authz.require(
                actionAccess(DEFAULT_ACCESS_SETTINGS, 'view'),
              ),
          );
          return context.json({ data }, 201);
        },
      );
  });

export default authorizationCreateDefaultAccessRule;
