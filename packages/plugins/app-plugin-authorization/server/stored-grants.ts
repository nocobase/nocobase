import type { AppAuthorization } from './authorization.js';
import { databaseHost } from './database/api.js';
import {
  databaseGrantViolations,
  type GrantFieldViolation,
} from './database/grant-validation.js';

/** One stored grant that no longer applies, as Permission check's configuration health lists it. */
export interface StoredGrantIssue {
  /** The key of the Permission Set that holds the grant. */
  readonly permissionSet: string;
  /** The Permission Set's title, when it has one. */
  readonly title?: string | { readonly key: string; readonly ns: string };
  /** The resource and action granted; absent for a write grant found by its place in the set (`field`). */
  readonly resource?: { readonly type: string; readonly id: string };
  readonly action?: string;
  /** Where in the set's grants a write grant's problem is, such as `grants[2].actions[0]`. */
  readonly field?: string;
  /**
   * The kind of problem, for a client that words it itself: the operation is no longer declared, the stored policy no
   * longer fits the operation, or a write grant names a field or relation a write cannot use.
   */
  readonly code: 'UNKNOWN_ACTION' | 'INVALID_POLICY' | 'INVALID_WRITE_GRANT';
  /** Why it no longer applies, as the registry or the database check says it. */
  readonly reason: string;
  /** What `reason` says as a code and the names in it, when the registry or the database check knows the problem. */
  readonly problem?: GrantFieldViolation['problem'];
  /** The whole problem in one English sentence, as start-up reports it. */
  readonly message: string;
}

/**
 * Every stored grant that no longer applies, naming its Permission Set, resource, action and problem: a grant that no
 * longer validates against the current resource or composite definitions, and a `database.collection` create or update
 * grant, given directly or through a composite action, that names a field or relation a write can no longer use. The
 * Permission Set routes refuse both when a set is saved, so these come from a seed, a direct write, or a Collection or
 * definition that changed afterwards.
 */
export async function storedGrantIssues(
  authz: AppAuthorization,
): Promise<StoredGrantIssue[]> {
  const sets = await authz.permissionSets.list();
  const checker = databaseHost(authz.database);
  const issues: StoredGrantIssue[] = [];
  for (const set of sets) {
    for (const grant of set.grants) {
      const label = `${grant.resource.type}:${grant.resource.id}`;
      const resource = { type: grant.resource.type, id: grant.resource.id };
      for (const action of grant.actions) {
        const registry =
          grant.resource.type === 'resource'
            ? authz.resources
            : authz.compositeResources;
        const invalid = registry.explainGrant({
          resource: grant.resource,
          action: action.action,
          ...(action.policy === undefined ? {} : { policy: action.policy }),
        });
        if (invalid) {
          issues.push({
            permissionSet: set.key,
            ...(set.title === undefined ? {} : { title: set.title }),
            resource,
            action: action.action,
            code: registry.getAction(grant.resource.id, action.action)
              ? 'INVALID_POLICY'
              : 'UNKNOWN_ACTION',
            reason: invalid.message,
            ...(invalid.problem ? { problem: invalid.problem } : {}),
            message: `Permission set ${set.key} grants ${label}.${action.action}, which no longer applies: ${invalid.message}`,
          });
          continue;
        }
        if (
          !checker ||
          (grant.resource.type !== 'composite' &&
            grant.resource.type !== 'resource')
        )
          continue;
        // What a composite action grants comes from its definition, so its write fields are checked as they are now.
        const definition = registry.getAction(grant.resource.id, action.action);
        for (const violation of await databaseGrantViolations(
          checker,
          definition?.grants ?? [],
        ))
          issues.push({
            permissionSet: set.key,
            ...(set.title === undefined ? {} : { title: set.title }),
            resource,
            action: action.action,
            code: 'INVALID_WRITE_GRANT',
            reason: violation.description,
            problem: violation.problem,
            message: `Permission set ${set.key} grants ${label}.${action.action}, whose database grants name what a write cannot use: ${violation.description}`,
          });
      }
    }
    if (!checker) continue;
    for (const violation of await databaseGrantViolations(checker, set.grants))
      issues.push({
        permissionSet: set.key,
        ...(set.title === undefined ? {} : { title: set.title }),
        field: violation.field,
        code: 'INVALID_WRITE_GRANT',
        reason: violation.description,
        problem: violation.problem,
        message: `Permission set ${set.key} has a write grant that no longer applies at ${violation.field}: ${violation.description}`,
      });
  }
  return issues;
}

/** The messages of `storedGrantIssues`, as start-up reports them. */
export async function storedGrantProblems(
  authz: AppAuthorization,
): Promise<string[]> {
  return (await storedGrantIssues(authz)).map((issue) => issue.message);
}

export interface StoredGrantReportOptions {
  /** Warn instead of throwing. */
  production: boolean;
  warn(message: string): void;
}

/** Throws in development and warns in production, as the workspace check does. */
export function reportStoredGrants(
  problems: readonly string[],
  options: StoredGrantReportOptions,
): void {
  if (!problems.length) return;
  if (!options.production)
    throw new Error(
      `Authorization has invalid stored grants:\n- ${problems.join('\n- ')}`,
    );
  for (const problem of problems) options.warn(`Authorization: ${problem}`);
}
