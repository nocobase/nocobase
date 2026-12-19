import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';
import type { SetPrimaryDepartment } from '@nocobase/app-plugin-users/server/tokens';
import type { DatabaseConnection } from '@nocobase/db';
import {
  groupBy,
  ORGANIZATION_NAMESPACE,
  OrganizationIndex,
  type OrganizationModel,
} from '../../shared/index.js';
import type {
  OrganizationCommit,
  OrganizationMembership,
  OrganizationQueryService,
} from '../tokens.js';
import { memberships, primaryDepartmentId } from './query-rules.js';
import type { OrganizationSnapshots } from './snapshots.js';

const subject = 'organization.department';
const targetedLimit = 100;

function inherited(rows: readonly OrganizationMembership[]): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    ids.add(row.departmentId);
    for (const id of row.ancestorIds) ids.add(id);
  }
  return ids;
}

export function registerDepartmentSubject(
  authz: AppAuthorization,
  queries: OrganizationQueryService,
  snapshots: OrganizationSnapshots,
): () => void {
  const directory = snapshots.registerSnapshotView((_model, index) => {
    const entries = new Map<
      string,
      { id: string; title: string; description: string }
    >();
    for (const { id, name, status } of index.departments.values()) {
      if (status === 'active')
        entries.set(id, {
          id,
          title: name,
          description: index.path(id).join(' / '),
        });
    }
    return entries;
  });
  return authz.subjects.add<DatabaseConnection>(subject, {
    async resolveFor(principal) {
      if (principal.type !== 'user') return [];
      // Sharing and restriction rules also consume subjects, even without role assignments.
      const rows = await queries.membershipsOf([principal.id]);
      return [...inherited(rows.get(principal.id) ?? [])];
    },
    async filterActive(ids, transaction) {
      if (!ids.length) return [];
      const source = transaction
        ? queries.withConnection(transaction)
        : queries;
      const departments = await source.departmentsById(ids);
      return ids.filter((id) => departments.get(id)?.status === 'active');
    },
    administration: {
      title: { ns: ORGANIZATION_NAMESPACE, key: 'recordAccess.department' },
      selection: {
        type: 'collection',
        async list({ search, page, pageSize }) {
          const term = search?.trim().toLowerCase();
          const rows = [...(await directory.get()).values()]
            .filter(
              (row) => !term || row.description.toLowerCase().includes(term),
            )
            .sort(
              (a, b) =>
                a.description.localeCompare(b.description) ||
                a.id.localeCompare(b.id),
            );
          return {
            total: rows.length,
            items: rows.slice((page - 1) * pageSize, page * pageSize),
          };
        },
        async resolve(ids) {
          const entries = await directory.get();
          return ids.flatMap((id) => entries.get(id) ?? []);
        },
      },
    },
  });
}

export function departmentGrantCandidates({
  before,
  after,
  changes,
}: Pick<OrganizationCommit, 'before' | 'after' | 'changes'>): Set<string> {
  const assignments = new Set<string>();
  const positions = new Set<string>();
  const departments = new Set<string>();
  for (const change of changes) {
    if (
      change.op === 'update' &&
      ![
        'userId',
        'positionId',
        'isPrimary',
        'departmentId',
        'parentId',
        'status',
      ].includes(change.field)
    )
      continue;
    if (change.collection === 'assignments') assignments.add(change.id);
    if (change.collection === 'positions') positions.add(change.id);
    if (change.collection === 'departments') departments.add(change.id);
  }

  const users = new Set<string>();
  if (!assignments.size && !positions.size && !departments.size) return users;
  // Check both sides for transfers, removals and reactivations. Traverse
  // overlapping subtrees once per model, even during a bulk reorganization.
  for (const model of [before, after]) {
    if (departments.size) {
      const children = groupBy(model.departments, (row) => row.parentId);
      const subtree = new Set(departments);
      for (const id of subtree)
        for (const child of children.get(id) ?? []) subtree.add(child.id);
      for (const row of model.positions)
        if (subtree.has(row.departmentId)) positions.add(row.id);
    }
    for (const row of model.assignments)
      if (
        row.status === 'active' &&
        (assignments.has(row.id) || positions.has(row.positionId))
      )
        users.add(row.userId);
  }
  return users;
}

export async function refreshDepartmentGrants(
  authz: AppAuthorization,
  commit: OrganizationCommit,
  setPrimaryDepartment?: SetPrimaryDepartment,
): Promise<void> {
  const users = departmentGrantCandidates(commit);
  if (!users.size) return;
  // Keep all of each candidate's assignments: another position can still
  // confer the same department or ancestor after a transfer.
  const index = (model: Readonly<OrganizationModel>) =>
    new OrganizationIndex({
      ...model,
      assignments: model.assignments.filter((row) => users.has(row.userId)),
    });
  const previous = index(commit.before);
  const current = index(commit.after);
  const changed: string[] = [];
  const primaryChanges = new Map<string | null, string[]>();
  for (const id of users) {
    const departmentId = primaryDepartmentId(current, id);
    if (primaryDepartmentId(previous, id) !== departmentId) {
      const ids = primaryChanges.get(departmentId) ?? [];
      ids.push(id);
      primaryChanges.set(departmentId, ids);
    } else {
      if (changed.length > targetedLimit) continue;
      const left = inherited(memberships(previous, id));
      const right = inherited(memberships(current, id));
      if (left.size === right.size && [...left].every((key) => right.has(key)))
        continue;
    }
    changed.push(id);
  }
  // The notification limit must never truncate the directory update.
  if (setPrimaryDepartment) {
    for (const [departmentId, ids] of primaryChanges)
      await setPrimaryDepartment(commit.connection, ids, departmentId);
  }
  const sets = authz.permissionSets.withTransaction(commit.connection);
  if (changed.length > targetedLimit) {
    await sets.notifyAssignmentsChanged({ type: subject, id: '*' });
    return;
  }
  for (const id of changed)
    await sets.notifyAssignmentsChanged({ type: 'user', id });
}
