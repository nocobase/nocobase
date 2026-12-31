import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { z } from 'zod';
import { actionAccess } from '@nocobase/authorization/core';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  RuleSchema,
  checkRule,
  getRules,
  SHARING_RULES_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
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
  submitSettingsMutation,
  AUTHORIZATION_API_TAGS as tags,
  assertRuleKeyAvailable,
  validateRuleFields,
  rethrowRuleConflict,
  SubjectRuleBody,
  SubjectsInput,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
  settingsSubmission,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationCreateSharingRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).post(
      '/authorization/sharingRules',
      requireRuleAccess(container, SHARING_RULES_SETTINGS, 'create'),

      settingsSubmission(container),
      describeAudit({
        operationName: auditOperationName('createRule'),
        action: 'create',
        resource: `resource:${SHARING_RULES_SETTINGS}`,
        target: () => ({ collection: auditCollection }),
        resolveTargets: ({ response }) => ({
          targets: [
            {
              collection: auditCollection,
              key: auditRecordKey(response, 'data', 'key'),
            },
          ],
        }),
      }),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${SHARING_RULES_SETTINGS}/create` }),
        tags,
        summary: 'Create a sharing rule',
        operationId: 'authorizationCreateSharingRule',
        description:
          'A sharing rule gives the listed subjects extra records for each action, in addition to their grants; it never selects all records. Include at least one recipient in `subjects` on every write. A resource, action, data scope or record access the registered model does not accept answers `400` with reason `INVALID_AUTHORIZATION_INPUT`. Requires `resource:authorization.sharingRules` `create`.',
        responses: {
          201: dataResponse(RuleSchema, 'The created rule.'),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'Missing or empty subjects (`INVALID_INPUT`), or the registered model does not accept a resource, action, data scope or record access the rule names (`INVALID_AUTHORIZATION_INPUT`).',
          ),
          409: apiErrorResponse(
            409,
            'A rule with this key already exists (`RULE_ALREADY_EXISTS`).',
          ),
        },
      }),
      apiValidator(
        'header',
        z.object({ 'idempotency-key': z.string().optional() }),
      ),
      apiValidator(
        'json',
        SubjectRuleBody.extend({
          subjects: SubjectsInput.min(1, 'Choose at least one recipient.'),
        }),
      ),
      async (context) => {
        const rule = await checkRule(host, context.req.valid('json'));
        await validateRuleFields(host, rule);
        const data = await submitSettingsMutation(
          rule,
          async (transaction) => {
            const bound = transaction ? api.withTransaction(transaction) : api;
            await assertRuleKeyAvailable((key) => bound.get(key), rule.key);
            return bound.create(rule).catch(rethrowRuleConflict(rule.key));
          },
          () =>
            context.var.authz.require(
              actionAccess(SHARING_RULES_SETTINGS, 'view'),
            ),
        );
        return context.json({ data }, 201);
      },
    );
  });

export default authorizationCreateSharingRule;
