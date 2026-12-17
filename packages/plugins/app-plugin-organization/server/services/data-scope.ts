import {
  anyScope,
  condition,
  idsScope,
  type AppAuthorization,
  type DatabaseScope,
} from '@nocobase/app-plugin-authorization/server';
import {
  ORGANIZATION_NAMESPACE,
  type OrganizationIndex,
} from '../../shared/index.js';

export interface OrganizationDataScope {
  /** Without an active membership, neither personal nor department rows apply. */
  readonly self: boolean;
  readonly departmentIds: readonly string[];
}

/** Pass null to omit a field on collections with a different ownership model. */
export function dataScopeFilter(
  userId: string,
  scope: OrganizationDataScope,
  {
    owner = 'ownerId',
    department = 'departmentId',
  }: { owner?: string | null; department?: string | null } = {},
): DatabaseScope {
  if (!scope.self) return false;
  const branches: DatabaseScope[] = [];
  if (owner !== null) branches.push(condition(owner, '$eq', userId));
  // One bound set however many departments apply; an empty set matches nothing.
  if (department !== null)
    branches.push(idsScope(department, scope.departmentIds));
  return anyScope(branches);
}

export type DepartmentScope = (
  userId: string,
  below: boolean,
) => OrganizationDataScope;

export function departmentScope(
  index: OrganizationIndex,
  former?: (id: string) => readonly string[],
): DepartmentScope {
  return (userId, below) => {
    const active = new Set<string>();
    for (const { department } of index.memberships(userId)) {
      active.add(department.id);
      if (below) {
        for (const id of index.descendantIds(department.id))
          if (index.departments.get(id)?.status === 'active') active.add(id);
      }
    }
    const ids = new Set(active);
    if (former)
      for (const id of active)
        for (const previous of former(id)) ids.add(previous);
    return { self: active.size > 0, departmentIds: [...ids] };
  };
}

export function registerDepartmentScopes(
  authz: AppAuthorization,
  view: { get(): Promise<DepartmentScope> },
): void {
  const ns = ORGANIZATION_NAMESPACE;
  for (const name of ['myDepartments', 'myDepartmentsAndBelow']) {
    // The database adapter reads requiredFields from the registered metadata.
    const fields = { requiredFields: ['ownerId', 'departmentId'] };
    authz.recordAccess.define({
      key: 'organization.' + name,
      title: { ns, key: 'recordAccess.' + name },
      description: { ns, key: 'recordAccess.' + name + 'Hint' },
      collections: ['*'],
      ...fields,
      personal: true,
      resolve: async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const scope = await view.get();
        return dataScopeFilter(
          principal.id,
          scope(principal.id, name === 'myDepartmentsAndBelow'),
        );
      },
    });
  }
}
