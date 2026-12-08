import { auditOperationName } from './audit-operation-name.js';
import { ApiError } from '@nocobase/app-server/router';
import {
  DefaultAccessConflictError,
  type DefaultAccessApi,
  type DefaultAccessRule,
  type DefaultAccessAuthorizationApi,
} from '@nocobase/authorization/default-access';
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

export const DEFAULT_ACCESS_RULE = 'default-access';

export const DEFAULT_ACCESS_SETTINGS: string = `authorization.${DEFAULT_ACCESS_RULE}`;

export const auditCollection = 'authorizationDefaultAccessRules';

type DefaultAccessAdministrationApi = DefaultAccessApi;
/** Returns the configured rule service, if the application enabled it. */
export function getRules(
  host: AppAuthorization,
):
  | DefaultAccessAuthorizationApi<DatabaseConnection>['defaultAccess']
  | undefined {
  return (
    host as AppAuthorization &
      Partial<DefaultAccessAuthorizationApi<DatabaseConnection>>
  ).defaultAccess;
}

/** Validates a rule against the application’s resource catalogue. */
export function checkRule(
  authz: AuthorizationExtensionHost,
  value: unknown,
): DefaultAccessRule {
  const { key, resource, actions } = parse.rule(value);
  const rule = { key, resource, actions };
  validateDataScopeRule(authz, rule);
  return rule;
}

/** Returns the rule named by the request or raises the API’s missing-rule error. */
export async function requireExisting(
  rules: DefaultAccessAdministrationApi,
  key: string,
): Promise<DefaultAccessRule> {
  const rule = await rules.get(key);
  if (rule) return rule;
  throw new ApiError({
    status: 'NOT_FOUND',
    reason: 'RULE_NOT_FOUND',
    domain: AUTHORIZATION_ERROR_DOMAIN,
    message: `Default-access rule ${key} was not found.`,
  });
}

/** Translates resource conflicts reported by the default-access store. */
export function translateDefaultAccessError(
  error: unknown,
): ApiError | undefined {
  return error instanceof DefaultAccessConflictError
    ? new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'DEFAULT_ACCESS_CONFLICT',
        domain: AUTHORIZATION_ERROR_DOMAIN,
        message: error.message,
        metadata: { existing: error.existing },
        cause: error,
      })
    : undefined;
}

/** Translated names of the rule's audit operations. */
export { auditOperationName };
