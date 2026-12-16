import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  organizationErrorHandler,
} from '../route-kit.js';
import type { DefaultOrganizationService } from '../services/pipeline.js';
import {
  organizationServiceToken,
  type OrganizationRouteOptions,
} from '../tokens.js';
import departmentOptions from './department-options.js';
import departmentNames from './department-names.js';
import listDepartments, { listDepartmentsRoute } from './list-departments.js';
import createDepartment, {
  createDepartmentRoute,
} from './create-department.js';
import renameDepartment, {
  renameDepartmentRoute,
} from './rename-department.js';
import moveDepartment, { moveDepartmentRoute } from './move-department.js';
import deleteDepartment, {
  deleteDepartmentRoute,
} from './delete-department.js';
import listMembers, { listMembersRoute } from './list-members.js';
import addMembers, { addMembersRoute } from './add-members.js';
import updateMember, { updateMemberRoute } from './update-member.js';
import deleteMember, { deleteMemberRoute } from './delete-member.js';
import search, { searchRoute } from './search.js';
import listUserDepartments, {
  listUserDepartmentsRoute,
} from './user-departments.js';
// The people-wide list and the two writes exist only for the live organization, not for drafts or versions.
import listAllMembers from './list-all-members.js';
import updateUserDepartments from './update-user-departments.js';
import transferMembers from './transfer-members.js';

function createRoutes(
  app: AppPluginApplication,
  options?: OrganizationRouteOptions,
): Hono {
  const router = new Hono().onError(organizationErrorHandler);
  const kit = createOrganizationRouteKit(app, options);
  for (const route of [
    listDepartmentsRoute,
    listMembersRoute,
    searchRoute,
    listUserDepartmentsRoute,
  ])
    route(kit);
  if (!options?.version) {
    for (const route of [
      createDepartmentRoute,
      renameDepartmentRoute,
      moveDepartmentRoute,
      deleteDepartmentRoute,
      addMembersRoute,
      updateMemberRoute,
      deleteMemberRoute,
    ])
      route(kit);
  }
  return router.route('/', kit.router);
}

export const extensionRoutes: AppRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const service = app.container.resolve(
      organizationServiceToken,
    ) as DefaultOrganizationService;
    const router = new Hono().onError(organizationErrorHandler);
    for (const [prefix, factory] of service.routes) {
      const routes = factory({
        createRoutes: (options) => createRoutes(app, options),
      });
      router.route(prefix, routes);
    }
    return new Hono().route('/organization', router);
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  listDepartments,
  createDepartment,
  renameDepartment,
  moveDepartment,
  deleteDepartment,
  listMembers,
  addMembers,
  updateMember,
  deleteMember,
  search,
  listUserDepartments,
  listAllMembers,
  updateUserDepartments,
  transferMembers,
  departmentOptions,
  departmentNames,
  extensionRoutes,
];
export default routes;
