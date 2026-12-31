import type { DatabaseConnection } from '@nocobase/db';
import type {
  DepartmentExtensions,
  DepartmentQueryService,
  SuperiorResult,
  DepartmentPerson,
  UserDepartment,
} from '../tokens.js';
import { tree, expand, assignments, members, people } from './read.js';

function candidates(job: UserDepartment): string[] {
  const parents = job.ancestorIds.slice().reverse();
  return job.isLeader ? parents : [job.id, ...parents];
}

export function createQueries(
  main: () => DatabaseConnection,
  extensions: DepartmentExtensions,
): DepartmentQueryService {
  return {
    async departmentsById(ids, { connection = main() } = {}) {
      const nodes = await tree(connection);
      return Object.fromEntries(
        ids.flatMap((id) => {
          const row = nodes.get(id);
          return row ? [[id, row]] : [];
        }),
      );
    },
    async membersOf(ids, { connection = main(), includeDescendants } = {}) {
      const selected = includeDescendants
        ? expand(await tree(connection), ids, true)
        : ids;
      const groups = await members(connection, selected, false);
      return [
        ...new Map(
          Object.values(groups)
            .flat()
            .map((p) => [p.id, p]),
        ).values(),
      ];
    },
    leadersOf(ids, { connection = main() } = {}) {
      return members(connection, ids, true);
    },
    async departmentsOf(ids, { connection = main() } = {}) {
      return assignments(connection, ids, await tree(connection));
    },
    async superiorsOf(
      ids,
      { connection = main(), levels, type = 'department', fromAssignmentId },
    ) {
      if (!Number.isSafeInteger(levels) || levels < 1)
        throw new RangeError('Expected a positive number of levels.');
      const nodes = await tree(connection);
      const source =
        type === 'direct'
          ? extensions.superiorEdges.list().find((e) => e.key === 'direct')
          : undefined;
      // A separate visited set per subject preserves shared leaders across independent chains.
      const chains = [...new Set(ids)].map((id) => ({
        id,
        seen: new Set([id]),
        frontier: [id],
        result: { levels: [], fallback: null } as SuperiorResult,
      }));
      for (let depth = 0; depth < levels; depth++) {
        const current = [...new Set(chains.flatMap((c) => c.frontier))];
        if (!current.length) break;
        const edges: Record<string, string[]> = source
          ? await source.edges(current, connection)
          : {};
        const targets = await people(connection, Object.values(edges).flat());
        const next = new Map<string, DepartmentPerson[]>();
        for (const id of current) {
          const direct = (Object.hasOwn(edges, id) ? edges[id] : []).flatMap(
            (key) => targets.get(key) ?? [],
          );
          if (direct.length) next.set(id, direct);
        }
        const missing = current.filter((id) => !next.has(id));
        const fallback = new Set(missing);
        const jobs = await assignments(connection, missing, nodes);
        const paths = new Map<string, string[]>();
        for (const id of missing) {
          const job = jobs[id].find((j) =>
            depth === 0 && fromAssignmentId !== undefined
              ? j.assignmentId === fromAssignmentId
              : j.isPrimary,
          );
          if (job) paths.set(id, candidates(job));
        }
        const leads = await members(
          connection,
          [...paths.values()].flat(),
          true,
        );
        for (const [id, path] of paths) {
          for (const key of path) {
            const group = leads[key].filter((p) => p.id !== id);
            if (group.length) {
              next.set(id, group);
              break;
            }
          }
        }
        for (const chain of chains) {
          if (!depth && type === 'direct' && fallback.has(chain.id))
            chain.result.fallback = source
              ? 'noDirectSuperior'
              : 'directSourceUnavailable';
          const group: DepartmentPerson[] = [];
          for (const id of chain.frontier)
            for (const person of next.get(id) ?? []) {
              if (!chain.seen.has(person.id)) {
                chain.seen.add(person.id);
                group.push(person);
              }
            }
          if (group.length) chain.result.levels.push(group);
          chain.frontier = group.map((p) => p.id);
        }
      }
      return Object.fromEntries(chains.map((c) => [c.id, c.result]));
    },
  };
}
