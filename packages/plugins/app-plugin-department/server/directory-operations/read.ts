import type { DatabaseConnection as Db } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { NodeRow } from '../../shared/rules.js';
import {
  current,
  ancestors,
  readTree,
  group,
  batches,
  startDay,
  type Assignment,
  type JobTitle,
} from '../storage.js';
import { departmentExtensionsToken, type DirectoryDraft } from '../tokens.js';
export interface Directory extends DirectoryDraft {
  rows: Assignment[];
  tree: Map<string, NodeRow>;
}
export async function readDirectory(
  container: ServiceContainer,
  connection: Db,
): Promise<DirectoryDraft> {
  return snapshot(container, connection);
}
export async function snapshot(
  container: ServiceContainer,
  db: Db,
  users?: string[],
  department?: string,
): Promise<Directory> {
  const tree = await readTree(db);
  const departments: DirectoryDraft['departments'] = new Map();
  for (const [id, row] of tree)
    if (!row.deletedAt)
      departments.set(id, {
        id,
        name: row.name,
        ancestorIds: ancestors(tree, id),
      });
  const jobTitles = new Map(
    (await db.repository<JobTitle>('departmentJobTitles').findMany()).map(
      ({ id, name, enabled }) => [id, { name, enabled }],
    ),
  );
  const superiorEdges: DirectoryDraft['superiorEdges'] = new Map();
  for (const source of container
    .resolve(departmentExtensionsToken)
    .superiorEdges.list())
    superiorEdges.set(
      source.key,
      new Map(Object.entries(await source.all(db))),
    );
  let rows: Assignment[] = [];
  if (users) {
    // Only leaders and external endpoints can participate in a cycle outside the edited population.
    const selected = new Set(users);
    for (const row of await current(db, { isLeader: true }))
      selected.add(row.userId);
    if (department)
      for (const row of await current(db, { departmentId: department }))
        selected.add(row.userId);
    for (const map of superiorEdges.values())
      for (const [user, targets] of map) {
        selected.add(user);
        for (const id of targets) selected.add(id);
      }
    for (const ids of batches([...selected])) {
      const list = await db.query
        .selectFrom<
          Assignment & { endedAt: Date | null } & Record<string, unknown>
        >('departmentAssignments')
        .selectAll()
        .where('endedAt', 'is', null)
        .where('userId', 'in', ids)
        .execute<Assignment>();
      rows.push(
        ...list.map((r) => ({
          ...r,
          isPrimary: Boolean(r.isPrimary),
          isLeader: Boolean(r.isLeader),
        })),
      );
    }
  } else rows = await current(db);
  const assignments: DirectoryDraft['assignments'] = new Map();
  for (const [id, list] of group(rows))
    assignments.set(
      id,
      list.map(
        ({ departmentId, jobTitleId, isPrimary, isLeader, startedAt }) => ({
          departmentId,
          jobTitleId,
          isPrimary,
          isLeader,
          startedAt: startDay(startedAt),
        }),
      ),
    );
  return {
    tree,
    rows,
    assignments,
    departments,
    jobTitles,
    superiorEdges,
    removals: new Map(),
  };
}
