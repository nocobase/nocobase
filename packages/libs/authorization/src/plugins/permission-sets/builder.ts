import type { PermissionGrant } from '../../core/grants.js';
import type { AuthorizationTitle } from '../../core/titles.js';
import type { PermissionSet } from './model.js';

/** Builds Permission Set data without writing to a store. */
export class PermissionSetBuilder {
  private readonly definition: PermissionSet;

  constructor(definition: PermissionSet) {
    this.definition = structuredClone(definition);
  }

  title(title: AuthorizationTitle): PermissionSetBuilder {
    return new PermissionSetBuilder({ ...this.definition, title });
  }

  grant(...grants: readonly PermissionGrant[]): PermissionSetBuilder;
  grant(
    check: import('../../core/access.js').AccessCheck<'resource' | 'page'>,
    options?: { scope: import('../../core/composite.js').DataScopeValue },
  ): PermissionSetBuilder;
  grant(...args: readonly unknown[]): PermissionSetBuilder {
    const [first, options] = args as [
      PermissionGrant | import('../../core/access.js').AccessCheck,
      { scope: import('../../core/composite.js').DataScopeValue }?,
    ];
    const grants: readonly PermissionGrant[] =
      first && 'action' in first
        ? [
            {
              resource: first.resource,
              actions: [
                {
                  action: first.action,
                  ...(options && 'scope' in options
                    ? {
                        policy: {
                          type: 'composite',
                          scopes: { [first.resource.id]: options.scope },
                        },
                      }
                    : {}),
                },
              ],
            },
          ]
        : (args as PermissionGrant[]);
    return new PermissionSetBuilder({
      ...this.definition,
      grants: [...this.definition.grants, ...grants],
    });
  }

  build(): PermissionSet {
    return structuredClone(this.definition);
  }
}

export function definePermissionSet(key: string): PermissionSetBuilder {
  if (!key) throw new TypeError('A Permission Set needs a key');
  return new PermissionSetBuilder({ key, grants: [] });
}
