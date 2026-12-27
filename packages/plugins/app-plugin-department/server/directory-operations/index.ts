import type { DirectoryDraft } from '../tokens.js';
import type { Input } from '../routes/schemas.js';
import { fail } from '../storage.js';
import { applyRemoval } from '../removal.js';
export { readDirectory } from './read.js';
export { checkDirectory, type DirectoryProblem } from './check.js';
function createDepartment(
  directory: DirectoryDraft,
  id: string,
  input: Input<'CreateDepartment'>,
): void {
  directory.departments.set(id, {
    id,
    name: input.name,
    ancestorIds: input.parentId ? [input.parentId] : [],
  });
}
function updateDepartment(
  directory: DirectoryDraft,
  id: string,
  input: Input<'UpdateDepartment'>,
): void {
  const d = directory.departments.get(id);
  if (!d) fail('NOT_FOUND');
  if (input.parentId !== undefined)
    d.ancestorIds = input.parentId ? [input.parentId] : [];
  if (input.name) d.name = input.name;
  if (input.leaderIds) {
    const leaders = new Set(input.leaderIds);
    for (const [user, rows] of directory.assignments) {
      const assignment = rows.find((r) => r.departmentId === id);
      if (assignment) assignment.isLeader = leaders.delete(user);
    }
    for (const user of leaders) {
      const rows = directory.assignments.get(user) ?? [];
      directory.assignments.set(user, [
        ...rows,
        {
          departmentId: id,
          jobTitleId: null,
          isPrimary: !rows.length,
          isLeader: true,
        },
      ]);
    }
  }
}
function addMembers(
  directory: DirectoryDraft,
  id: string,
  input: Input<'AddMembers'>,
): void {
  if (!directory.departments.has(id)) fail('NOT_FOUND');
  for (const { userId, jobTitleId, isLeader } of input.members) {
    const rows = directory.assignments.get(userId) ?? [];
    directory.assignments.set(userId, [
      ...rows,
      { departmentId: id, jobTitleId, isLeader, isPrimary: !rows.length },
    ]);
  }
}
function replaceAssignments(
  directory: DirectoryDraft,
  id: string,
  input: Input<'ReplaceAssignments'>,
): void {
  directory.assignments.set(id, input.assignments);
}
function createJobTitle(
  directory: DirectoryDraft,
  id: string,
  input: Input<'CreateJobTitle'>,
): { id: string; name: string; enabled: boolean } {
  const p = { name: input.name, enabled: true };
  directory.jobTitles.set(id, p);
  return { id, ...p };
}
function updateJobTitle(
  directory: DirectoryDraft,
  id: string,
  input: Input<'UpdateJobTitle'>,
): { id: string; name: string; enabled: boolean } {
  const p = directory.jobTitles.get(id);
  if (!p) fail('NOT_FOUND');
  Object.assign(p, input);
  return { id, ...p };
}
async function deleteJobTitle(
  directory: DirectoryDraft,
  id: string,
  isUsed: (id: string) => boolean | Promise<boolean>,
): Promise<void> {
  if (!directory.jobTitles.has(id)) fail('NOT_FOUND');
  if (await isUsed(id)) fail('JOB_TITLE_IN_USE');
  directory.jobTitles.delete(id);
}
export const departmentOperations: {
  createDepartment: typeof createDepartment;
  updateDepartment: typeof updateDepartment;
  addMembers: typeof addMembers;
  replaceAssignments: typeof replaceAssignments;
  createJobTitle: typeof createJobTitle;
  updateJobTitle: typeof updateJobTitle;
  deleteJobTitle: typeof deleteJobTitle;
  removeDepartment: typeof applyRemoval;
} = {
  createDepartment,
  updateDepartment,
  addMembers,
  replaceAssignments,
  createJobTitle,
  updateJobTitle,
  deleteJobTitle,
  removeDepartment: applyRemoval,
};
