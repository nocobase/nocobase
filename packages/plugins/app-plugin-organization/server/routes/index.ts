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

function createRoutes(
  app: AppPluginApplication,
  options?: OrganizationRouteOptions,
): Hono {
  const router = new Hono().onError(organizationErrorHandler);
  const kit = createOrganizationRouteKit(app, options);
  for (const route of [
    listDepartmentsRoute,
    createDepartmentRoute,
    renameDepartmentRoute,
    moveDepartmentRoute,
    deleteDepartmentRoute,
    listMembersRoute,
    addMembersRoute,
    updateMemberRoute,
    deleteMemberRoute,
    searchRoute,
    listUserDepartmentsRoute,
  ])
    route(kit);
  return router.route('/', kit.router);
}

const extensions: AppRouteContribution<AppPluginApplication> = defineApiRoutes(
  (app) => {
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
  },
);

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
  extensions,
];
export default routes;
