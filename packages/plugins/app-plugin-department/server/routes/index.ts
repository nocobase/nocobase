import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import GetTree from './get-tree.js';
import SearchDirectory from './search-directory.js';
import ListMembers from './list-members.js';
import GetMember from './get-member.js';
import ListPeople from './list-people.js';
import GetDepartment from './get-department.js';
import ListJobTitles from './list-job-titles.js';
import CreateDepartment from './create-department.js';
import UpdateDepartment from './update-department.js';
import RemoveDepartment from './remove-department.js';
import AddMembers from './add-members.js';
import ReplaceAssignments from './replace-assignments.js';
import CreateJobTitle from './create-job-title.js';
import UpdateJobTitle from './update-job-title.js';
import DeleteJobTitle from './delete-job-title.js';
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
  ListJobTitles,
  CreateDepartment,
  UpdateDepartment,
  RemoveDepartment,
  AddMembers,
  ReplaceAssignments,
  CreateJobTitle,
  UpdateJobTitle,
  DeleteJobTitle,
  SyncPrimaryDepartments,
  departmentGetMyDepartments,
  departmentListDepartmentOptions,
  departmentListDepartmentNames,
  departmentListPeopleCandidates,
  GetDepartment,
];
export default routes;
