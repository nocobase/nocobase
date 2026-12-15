// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts.
export { default } from './plugin.js';
export { ORGANIZATION_PATHS, ORGANIZATION_ROUTES } from './routes.js';
export {
  createOrganizationApi,
  useLoad,
  useOrganizationApi,
  type Loaded,
  type DepartmentView,
  type MemberPage,
  type MemberView,
  type OrganizationApi,
  type OrganizationSearch,
  type OrganizationUser,
} from './lib/api.js';
export {
  DepartmentTree,
  type DepartmentTreeProps,
} from './components/department-tree.js';
export {
  buildTree,
  deleteBlock,
  moveBlock,
  type DepartmentNode,
  type DepartmentTree as DepartmentTreeModel,
} from './lib/tree.js';
export {
  ORGANIZATION_MANAGEMENT_PATH,
  OrganizationSetupNotice,
} from './components/setup-notice.js';
