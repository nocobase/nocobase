import {
  reportingGraph,
  findCycles,
  type NodeRow,
} from '../../shared/rules.js';
import { ancestorPath } from '../storage.js';
import type { DirectoryDraft, DepartmentSummary } from '../tokens.js';
import type { Directory } from './read.js';
export interface DirectoryProblem {
  reason: string;
  ids: string[];
  metadata: Record<string, unknown>;
}
export function checkDirectory(
  before: DirectoryDraft,
  after: DirectoryDraft,
): DirectoryProblem[] {
  return prepareDirectory(before, after, new Date(0)).problems;
}
export function prepareDirectory(
  before: DirectoryDraft,
  after: DirectoryDraft,
  now: Date,
): {
  problems: DirectoryProblem[];
  tree: Map<string, NodeRow>;
  departments: DirectoryDraft['departments'];
  jobTitles: DirectoryDraft['jobTitles'];
  structure: Set<string>;
} {
  const problems: DirectoryProblem[] = [];
  let subject: string[] = [];
  function report(reason: string, metadata: Record<string, unknown> = {}) {
    problems.push({ reason, metadata, ids: subject });
  }
  const directory = {
    ...after,
    jobTitles: new Map(
      Array.from(after.jobTitles, ([id, title]) => [id, { ...title }]),
    ),
  };
  // Snapshots also carry archived rows. Plain drafts only describe active departments.
  const tree = new Map((before as Partial<Directory>).tree);
  for (const [id, d] of before.departments)
    if (!tree.has(id))
      tree.set(id, {
        id,
        name: d.name,
        parentId: d.ancestorIds.at(-1) ?? null,
        sort: 0,
        deletedAt: null,
        recordsDisposition: null,
        recordsTransferredToId: null,
      });
  const structure = new Set<string>();
  const siblingNames = new Set<string>();
  const sorts = new Map<string | null, number>();
  for (const r of tree.values())
    if (!r.deletedAt)
      sorts.set(r.parentId, Math.max(sorts.get(r.parentId) ?? 0, r.sort));
  for (const [id, row] of tree)
    if (!row.deletedAt && !directory.departments.has(id)) {
      subject = [id];
      const records = directory.removals?.get(id)?.records;
      if (!records) report('INVALID_INPUT');
      if (
        records?.mode === 'transfer' &&
        !directory.departments.has(records.departmentId)
      )
        report('REFERENCED_RESOURCE_NOT_FOUND');
      tree.set(id, {
        ...row,
        deletedAt: now,
        recordsDisposition: records?.mode ?? null,
        recordsTransferredToId:
          records?.mode === 'transfer' ? records.departmentId : null,
      });
      structure.add(id);
    }
  for (const [id, d] of directory.departments) {
    subject = [id];
    const parentId = d.ancestorIds.at(-1) ?? null;
    if (parentId && !directory.departments.has(parentId))
      report('REFERENCED_RESOURCE_NOT_FOUND');
    const name = d.name.trim();
    if (!name || name.length > 100 || name.includes('/'))
      report('DEPARTMENT_NAME_INVALID');
    const key = JSON.stringify([parentId, name]);
    if (siblingNames.has(key)) report('DEPARTMENT_NAME_TAKEN', { name });
    siblingNames.add(key);
    const old = tree.get(id);
    if (old?.deletedAt || id !== d.id) report('INVALID_INPUT');
    let sort = old?.sort ?? 0;
    if (!old || parentId !== old.parentId) {
      sort = (sorts.get(parentId) ?? 0) + 1;
      sorts.set(parentId, sort);
      structure.add(id);
    }
    tree.set(id, {
      id,
      name,
      parentId,
      sort,
      deletedAt: null,
      recordsDisposition: null,
      recordsTransferredToId: null,
    });
  }

  const departments = new Map<string, DepartmentSummary>();
  for (const [id, d] of directory.departments) {
    subject = [id];
    const path = ancestorPath(tree, id);
    if (!path) report('DEPARTMENT_PARENT_INVALID');
    departments.set(id, { ...d, ancestorIds: path ?? [] });
  }
  const previous = before.assignments;
  const allowed = new Set(
    directory.carriedAssignments?.map(({ userId, departmentId, jobTitleId }) =>
      JSON.stringify([userId, departmentId, jobTitleId]),
    ),
  );
  const names = new Set<string>();
  for (const [id, p] of directory.jobTitles) {
    subject = [id];
    p.name = p.name.trim();
    if (!p.name || p.name.length > 50) report('INVALID_INPUT');
    if (names.has(p.name)) report('JOB_TITLE_NAME_TAKEN', { name: p.name });
    names.add(p.name);
  }
  for (const [user, rows] of directory.assignments) {
    const ids = new Set<string>();
    for (const r of rows) {
      subject = [user, r.departmentId];
      if (!directory.departments.has(r.departmentId))
        report('REFERENCED_RESOURCE_NOT_FOUND');
      if (ids.has(r.departmentId)) report('ASSIGNMENT_DUPLICATED');
      ids.add(r.departmentId);
      if (r.jobTitleId !== null) {
        const p = directory.jobTitles.get(r.jobTitleId);
        if (!p) report('REFERENCED_RESOURCE_NOT_FOUND');
        if (
          p &&
          !p.enabled &&
          !allowed.has(JSON.stringify([user, r.departmentId, r.jobTitleId])) &&
          !previous
            .get(user)
            ?.some(
              (old) =>
                old.departmentId === r.departmentId &&
                old.jobTitleId === r.jobTitleId,
            )
        )
          report('JOB_TITLE_DISABLED', { name: p.name });
      }
    }
    subject = [user];
    if (rows.length && rows.filter((r) => r.isPrimary).length !== 1)
      report('PRIMARY_DEPARTMENT_REQUIRED');
  }

  for (const chain of findCycles(
    reportingGraph(before),
    reportingGraph({ ...directory, departments }),
  )) {
    subject = chain;
    report('REPORTING_CYCLE', { chain });
  }
  return {
    problems,
    tree,
    departments,
    structure,
    jobTitles: directory.jobTitles,
  };
}
