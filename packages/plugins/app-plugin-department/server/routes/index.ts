import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import GetTree from './get-tree.js';
import SearchDirectory from './search-directory.js';
import ListMembers from './list-members.js';
import GetMember from './get-member.js';
import ListPeople from './list-people.js';
import GetDepartment from './get-department.js';
import ListPositions from './list-positions.js';
import CreateDepartment from './create-department.js';
import UpdateDepartment from './update-department.js';
import RemoveDepartment from './remove-department.js';
import AddMembers from './add-members.js';
import ReplaceAssignments from './replace-assignments.js';
import CreatePosition from './create-position.js';
import UpdatePosition from './update-position.js';
import DeletePosition from './delete-position.js';
import SyncPrimaryDepartments from './sync-primary-departments.js';
import departmentGetMyDepartments from './picker/me.js';
import departmentListDepartmentOptions from './picker/options.js';
import departmentListDepartmentNames from './picker/names.js';
import departmentListPeopleCandidates from './picker/candidates.js';
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  GetTree,
  SearchDirectory,
  ListMembers,
  GetMember,
  ListPeople,
  ListPositions,
  CreateDepartment,
  UpdateDepartment,
  RemoveDepartment,
  AddMembers,
  ReplaceAssignments,
  CreatePosition,
  UpdatePosition,
  DeletePosition,
  SyncPrimaryDepartments,
  departmentGetMyDepartments,
  departmentListDepartmentOptions,
  departmentListDepartmentNames,
  departmentListPeopleCandidates,
  GetDepartment,
];
export default routes;
