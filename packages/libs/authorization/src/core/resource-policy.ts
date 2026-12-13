import type { RepositoryPolicy } from '@nocobase/repository-input/internal/policy';
import type { AccessCheck } from './access.js';
import type { AccessConstraintService } from './constraints.js';
import type {
  AuthorizationGrant,
  AuthorizationGrantService,
} from './grants.js';
import type { RecordAccessRegistry } from './record-access.js';
import type { ResourceRegistry } from './resources.js';
import type { CompositeResourceCheck } from './composite.js';
import type {
  AuthorizationDecision,
  AuthorizationIdentity,
  AuthorizationRequest,
} from './types.js';

export type ResourcePolicies = Readonly<Record<string, RepositoryPolicy>>;

/** Expand only this action. Its underlying grants never enter the global collection grant pool. */
export async function resourceDecision(
  check: AccessCheck,
  identity: AuthorizationIdentity,
  resources: ResourceRegistry,
  recordAccess: RecordAccessRegistry,
  grants: AuthorizationGrantService,
  constraints: AccessConstraintService,
  decide: (
    request: AuthorizationRequest<unknown>,
    scoped: AuthorizationGrantService,
  ) => Promise<AuthorizationDecision>,
  compose: (checks: readonly CompositeResourceCheck[]) => unknown,
): Promise<AuthorizationDecision> {
  const def = resources.get(check.resource.id);
  const definition = resources.getAction(check.resource.id, check.action);
  if (!def || !definition) return denied('UNKNOWN_RESOURCE_ACTION');
  const unrestricted = await grants.unrestricted?.(identity);
  const held: readonly AuthorizationGrant[] = unrestricted
    ? [{ ...check, source: { plugin: 'authorization', id: 'unrestricted' } }]
    : await grants.resolve({ ...identity, ...check });
  const expanded = held.flatMap((grant) => resources.expand(grant));
  if (!expanded.length) return denied('NO_MATCHING_GRANT');
  const checks: CompositeResourceCheck[] = [];
  const policies: Record<string, RepositoryPolicy> = Object.create(
    null,
  ) as Record<string, RepositoryPolicy>;
  for (const [index, target] of definition.grants.entries()) {
    const op = target.actions[0];
    const slot =
      def.collection ?? def.actions[check.action].scopes![index].slot;
    const branch = op.scopeKey
      ? await constraints.resolve({ ...identity, ...check, scopeKey: slot })
      : [];
    const matches = expanded
      .filter(
        (g) =>
          g.resource.id === target.resource.id &&
          g.action === op.action &&
          g.origin?.scopeKey === op.scopeKey,
      )
      .map((grant): AuthorizationGrant => ({
        ...grant,
        origin: {
          ...grant.origin!,
          constraints: branch,
          // A role's personal selection adds no rows to a system credential. Restrictions still apply.
          ...(identity.keyScope?.personless &&
          grant.origin?.selection?.type === 'recordAccess' &&
          recordAccess.get(grant.origin.selection.key)?.personal
            ? { selection: undefined }
            : {}),
          ...(unrestricted && op.scopeKey
            ? { selection: { type: 'all' } }
            : {}),
        },
      }));
    const scoped: AuthorizationGrantService = {
      resolve: async () => matches,
      resolveAll: async () => matches,
    };
    const request = {
      ...identity,
      resource: target.resource,
      action: op.action,
      params: {
        alignRead: true,
        operation: { resource: check.resource.id, action: check.action },
      },
    };
    const decision = await decide(request, scoped);
    if (decision.effect === 'deny') return decision;
    const result = { resource: target.resource, action: op.action, decision };
    checks.push(result);
    const database = compose([result]) as ResourcePolicies | undefined;
    const policy = database?.[target.resource.id];
    if (!policy || !policy[op.action as keyof RepositoryPolicy])
      return denied('NO_RECORD_ACCESS');
    const write = op.action === 'delete' ? policy.delete : policy.update;
    policies[slot] =
      typeof write === 'object'
        ? {
            ...policy,
            read: {
              scope: write.scope,
              fields: decision.conditions?.readFields as readonly string[],
              relations: false,
            },
          }
        : policy;
  }
  return {
    effect: 'conditional',
    conditions: { type: 'resource', checks, policies },
    reasons: checks.flatMap((item) => item.decision.reasons),
  };
}

export function denied(code: string): AuthorizationDecision {
  return {
    effect: 'deny',
    reasons: [{ code, message: 'Authorization denied' }],
  };
}
