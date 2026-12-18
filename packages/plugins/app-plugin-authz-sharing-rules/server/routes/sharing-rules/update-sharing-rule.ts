import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  RuleSchema,
  checkRule,
  requireExisting,
  getRules,
  SHARING_RULES_SETTINGS,
  auditCollection,
} from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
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
  rethrowRuleConflict,
  RuleParams,
  SubjectRulePatchBody,
  SubjectsInput,
} from '@nocobase/app-plugin-authorization/server/extension';
import { Hono } from 'hono';
import {
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';

const authorizationUpdateSharingRule: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).patch(
      '/authorization/sharingRules/:key',
      requireRuleAccess(container, SHARING_RULES_SETTINGS, 'edit'),

      describeAudit({
        operationName: auditOperationName('updateRule'),
        action: 'update',
        resource: `resource:${SHARING_RULES_SETTINGS}`,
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
        summary: 'Update a sharing rule',
        operationId: 'authorizationUpdateSharingRule',
        description:
          'Every update requires the full `subjects` list with at least one recipient, even when renaming the rule. Omitted fields other than `subjects` keep their previous values. Set `title` or `reason` to `null` to clear it. A changed `key` renames the rule. A resource, action, data scope or record access the registered model does not accept answers `400` with reason `INVALID_AUTHORIZATION_INPUT`. Requires a signed-in session with `resource:authorization.sharingRules` `edit`.',
        responses: {
          200: dataResponse(RuleSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'Missing or empty subjects (`INVALID_INPUT`), or the registered model does not accept a resource, action, data scope or record access the rule names (`INVALID_AUTHORIZATION_INPUT`).',
          ),
          404: apiErrorResponse(
            404,
            'The rule does not exist (`RULE_NOT_FOUND`).',
          ),
          409: apiErrorResponse(
            409,
            'Another rule already uses the new key (`RULE_ALREADY_EXISTS`).',
          ),
        },
      }),
      apiValidator('param', RuleParams),
      apiValidator(
        'json',
        SubjectRulePatchBody.extend({
          subjects: SubjectsInput.min(1, 'Choose at least one recipient.'),
        }),
      ),
      async (context) => {
        const { key } = context.req.valid('param');
        const rule = await checkRule(host, {
          ...(await requireExisting(api, key)),
          ...context.req.valid('json'),
        });
        await validateRuleFields(host, rule);
        // A changed `key` renames the rule, and the new key must be free.
        await assertRuleKeyAvailable((next) => api.get(next), rule.key, key);
        return context.json({
          data: await api
            .update(key, rule)
            .catch(rethrowRuleConflict(rule.key)),
        });
      },
    );
  });

export default authorizationUpdateSharingRule;
