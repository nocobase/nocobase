import type { UserAdministrationService } from '@nocobase/app-plugin-authentication';
import type { DatabaseConnection } from '@nocobase/db';
import type {
  OrganizationPerson,
  OrganizationQueryService,
} from '../tokens.js';
import {
  departmentInfo,
  managementCandidates,
  managementChain,
  memberships,
} from './query-rules.js';
import type { OrganizationSnapshots } from './snapshots.js';

function batch<T>(
  ids: Iterable<string>,
  lookup: (id: string) => T,
): Map<string, T> {
  const result = new Map<string, T>();
  for (const id of ids) if (!result.has(id)) result.set(id, lookup(id));
  return result;
}

// Fetch each candidate at most once per call, in pages the user service can return in full.
async function people(
  users: UserAdministrationService,
  ids: Set<string>,
): Promise<Map<string, OrganizationPerson>> {
  const result = new Map<string, OrganizationPerson>();
  const keys = [...ids];
  for (let i = 0; i < keys.length; i += 100) {
    const { items } = await users.list({
      kind: 'person',
      userIds: keys.slice(i, i + 100),
      pageSize: 100,
    });
    for (const { id, disabledAt } of items)
      result.set(id, { userId: id, disabled: disabledAt !== null });
  }
  return result;
}

export function createOrganizationQueries(
  snapshots: OrganizationSnapshots,
  users: UserAdministrationService,
  connection: DatabaseConnection = snapshots.connection,
): OrganizationQueryService {
  // Binding Authentication constructs an Auth instance. Membership and department
  // queries need only the organization connection, even inside a transaction.
  let bound: UserAdministrationService | undefined;
  const accounts = () => (bound ??= users.withConnection(connection));
  const managementChainsOf: OrganizationQueryService['managementChainsOf'] =
    async (ids, options) => {
      const snapshot = await snapshots.get(connection);
      const candidates = batch(ids, (id) =>
        managementCandidates(snapshot, id, options?.departmentId),
      );
      const required = new Set<string>();
      for (const [id, levels] of candidates) {
        if (levels.length) required.add(id);
        for (const level of levels)
          for (const person of level.userIds) required.add(person);
      }
      const found = await people(accounts(), required);
      return batch(candidates.keys(), (id) =>
        managementChain(id, candidates.get(id)!, found),
      );
    };
  return {
    withConnection: (session) =>
      createOrganizationQueries(snapshots, users, session),
    revision: () => snapshots.revision(connection),
    managementChainsOf,
    async managersOf(ids, options) {
      const chains = await managementChainsOf(ids, options);
      return batch(chains.keys(), (id) => chains.get(id)?.[0]?.people ?? []);
    },
    async headsOf(ids) {
      const { index } = await snapshots.get(connection);
      const heads = batch(ids, (id) =>
        index.departments.get(id)?.status === 'active'
          ? index.head(id)?.userId
          : undefined,
      );
      const found = await people(
        accounts(),
        new Set([...heads.values()].filter((id) => id !== undefined)),
      );
      return batch(heads.keys(), (id) => {
        const head = heads.get(id);
        return head === undefined ? null : (found.get(head) ?? null);
      });
    },
    async membershipsOf(ids) {
      const { index } = await snapshots.get(connection);
      return batch(ids, (id) => memberships(index, id));
    },
    async membersOf(ids, options) {
      const { index } = await snapshots.get(connection);
      return batch(ids, (id) =>
        index.departments.get(id)?.status === 'active'
          ? [...index.members(id, options?.includeDescendants).keys()]
          : [],
      );
    },
    async departmentsById(ids) {
      const { index } = await snapshots.get(connection);
      return batch(ids, (id) => departmentInfo(index, id));
    },
  };
}
