import { auditOperationName } from './audit-operation-name.js';
import { ApiError } from '@nocobase/app-server/router';
import {
  type RestrictionRule,
  type RestrictionRulesApi,
  type RestrictionRulesAuthorizationApi,
} from '@nocobase/authorization/restriction-rules';
import {
  AUTHORIZATION_ERROR_DOMAIN,
  parse,
  validateDataScopeRule,
  type AuthorizationExtensionHost,
} from '@nocobase/app-plugin-authorization/server/extension';
import { type AppAuthorization } from '@nocobase/app-plugin-authorization/server';
import { type DatabaseConnection } from '@nocobase/db';

/** The schema returned by the rule administration endpoints. */
export { RuleSchema } from './schemas.js';

export const RESTRICTION_RULES_RULE = 'restriction-rules';

export const RESTRICTION_RULES_SETTINGS: string = `authorization.${RESTRICTION_RULES_RULE}`;

export const auditCollection = 'authorizationRestrictionRules';

type RestrictionRulesAdministrationApi = Omit<
  RestrictionRulesApi,
  'withTransaction'
>;
/** Returns the configured rule service, if the application enabled it. */
export function getRules(
  host: AppAuthorization,
):
  | RestrictionRulesAuthorizationApi<DatabaseConnection>['restrictionRules']
  | undefined {
  return (
    host as AppAuthorization &
      Partial<RestrictionRulesAuthorizationApi<DatabaseConnection>>
  ).restrictionRules;
}

/** Validates a rule against the application’s resource catalogue. */
export function checkRule(
  authz: AuthorizationExtensionHost,
  value: unknown,
): RestrictionRule {
  const rule = parse.rule(value, { withSubjects: true });
  validateDataScopeRule(authz, rule);
  return { ...rule, subjects: rule.subjects ?? [] };
}

/** Returns the rule named by the request or raises the API’s missing-rule error. */
export async function requireExisting(
  api: RestrictionRulesAdministrationApi,
  key: string,
): Promise<RestrictionRule> {
  const rule = await api.get(key);
  if (rule) return rule;
  throw new ApiError({
    status: 'NOT_FOUND',
    reason: 'RULE_NOT_FOUND',
    domain: AUTHORIZATION_ERROR_DOMAIN,
    message: `Restriction rule ${key} was not found.`,
  });
}

/** Translated names of the rule's audit operations. */
export { auditOperationName };
