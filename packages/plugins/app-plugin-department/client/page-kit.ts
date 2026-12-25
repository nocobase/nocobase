/**
 * What the department pages compose, for applications that take a page over with `nocobase plugin eject department`:
 * the module frame with its tabs, the two list views, and the drawers and dialogs below them. Each page file under
 * `client/pages/` only wires these together, so an application's copy keeps working as the plugin evolves.
 */
export { DepartmentFrame } from './components/department-frame.js';
export { MembersView } from './views/members/index.js';
export { DepartmentForm } from './views/members/department-form.js';
export { RemoveDepartment } from './views/members/remove-department.js';
export { AddMembers } from './views/members/add-members.js';
export { MemberEditor } from './views/members/member-editor.js';
export { ActionPanel } from './views/members/action-panel.js';
export { JobTitlesView } from './views/job-titles/index.js';
export { JobTitleForm } from './views/job-titles/job-title-form.js';
export { NotFoundView } from './views/not-found/index.js';
export {
  useDepartmentApi,
  type DepartmentApi,
  type MemberOrder,
  type MemberRow,
  type JobTitle,
  type JobTitleOrder,
} from './lib/api.js';
/** The frames of the drawers and dialogs, for windows of another plugin that open beside them. */
export {
  RouteDialog,
  type RouteDialogProps,
} from './components/route-dialog.js';
export {
  RouteDrawer,
  type RouteDrawerProps,
} from './components/route-drawer.js';
