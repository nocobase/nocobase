import { auditOperationName } from './audit-operation-name.js';
import { ApiError } from '@nocobase/app-server/router';
import {
  type SharingRule,
  type SharingRulesApi,
  type SharingRulesAuthorizationApi,
} from '@nocobase/authorization/sharing-rules';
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

export const SHARING_RULES_RULE = 'sharing-rules';

export const SHARING_RULES_SETTINGS: string = 'authorization.sharingRules';

export const auditCollection = 'authorizationSharingRules';

type SharingRulesAdministrationApi = Omit<SharingRulesApi, 'withTransaction'>;
/** Returns the configured rule service, if the application enabled it. */
export function getRules(
  host: AppAuthorization,
):
  SharingRulesAuthorizationApi<DatabaseConnection>['sharingRules'] | undefined {
  return (
    host as AppAuthorization &
      Partial<SharingRulesAuthorizationApi<DatabaseConnection>>
  ).sharingRules;
}

/** Validates a rule against the application’s resource catalogue. */
export async function checkRule(
  authz: AuthorizationExtensionHost,
  value: unknown,
  transaction?: DatabaseConnection,
): Promise<SharingRule> {
  const rule = parse.rule(value, { withSubjects: true });
  validateDataScopeRule(authz, rule);
  const subjects = rule.subjects ?? [];
  // A subject type may keep some of its ids from being shared with, such as service accounts, which act as no person.
  for (const type of new Set(subjects.map((subject) => subject.type))) {
    const definition = authz.subjects.get(type);
    if (!definition?.filterShareable) continue;
    const ids = subjects
      .filter((subject) => subject.type === type)
      .map((subject) => subject.id);
    const shareable = new Set(
      await definition.filterShareable(ids, transaction),
    );
    const refused = ids.filter((id) => !shareable.has(id));
    if (refused.length)
      throw new TypeError(
        `A sharing rule cannot name ${type} ${refused.join(', ')}: only people can be shared with.`,
      );
  }
  return { ...rule, subjects };
}

/** Returns the rule named by the request or raises the API’s missing-rule error. */
export async function requireExisting(
  api: SharingRulesAdministrationApi,
  key: string,
): Promise<SharingRule> {
  const rule = await api.get(key);
  if (rule) return rule;
  throw new ApiError({
    status: 'NOT_FOUND',
    reason: 'RULE_NOT_FOUND',
    domain: AUTHORIZATION_ERROR_DOMAIN,
    message: `Sharing rule ${key} was not found.`,
  });
}

/** Translated names of the rule's audit operations. */
export { auditOperationName };
