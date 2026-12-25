import { lazy, type LazyExoticComponent, type ReactElement } from 'react';

export { default } from './plugin.js';
export { departmentClientExtensionsToken } from './extensions.js';
export type * from './extensions.js';
export {
  DepartmentSelect,
  type DepartmentSelectProps,
} from './components/department-select.js';
export {
  DepartmentFilterTree,
  type DepartmentFilterTreeProps,
  type DepartmentFilterValue,
} from './components/department-filter-tree.js';
export {
  DepartmentPeoplePicker,
  type DepartmentPeoplePickerProps,
} from './components/department-people-picker.js';
export {
  DepartmentName,
  type DepartmentNameProps,
} from './components/department-name.js';
export {
  DepartmentPickerDialog,
  type DepartmentPickerDialogProps,
  type DepartmentPickerItem,
} from './components/department-picker-dialog.js';
export {
  useMyDepartments,
  type MyDepartmentsResult,
} from './hooks/use-department-data.js';
export { DepartmentDirectoryProvider } from './components/department-directory-provider.js';
export { DepartmentWorkspaceProvider } from './components/department-workspace-provider.js';
export { useDepartmentWorkspace } from './hooks/use-department-workspace.js';
export type {
  DepartmentEditorExtension,
  DepartmentEditorResult,
  DepartmentEditorSession,
  DepartmentEditorTarget,
  DepartmentHighlight,
  DepartmentWorkspace,
} from './lib/workspace.js';
export { createDepartmentApi, type DepartmentApi } from './lib/api.js';
export {
  OverlayScopeProvider,
  type OverlayScopeProviderProps,
} from './components/overlay-scope.js';
export type {
  CandidatesPage,
  DepartmentCandidate,
  DepartmentDirectoryClient,
  DepartmentNameView,
  DepartmentOption,
  DepartmentPerson,
  DepartmentTreeEntry,
  DepartmentTreeView,
  ListCandidatesInput,
  ListPeopleInput,
  MyDepartment,
  PeoplePage,
} from './lib/directory.js';

/**
 * The Departments & members page, for a route of the application's own; render it inside a Suspense boundary, which
 * every route of the application has. It checks `department.read` and `department.manage` itself. Declare
 * `departmentPageChildren('members')` as the route's children so its drawers open there. Loaded on first render, so
 * importing the components above does not load the management pages.
 */
export const DepartmentMembersPage: LazyExoticComponent<() => ReactElement> =
  lazy(() => import('./pages/members/index.js'));

/** The Job titles page, embedded the same way as `DepartmentMembersPage`, with `departmentPageChildren('jobTitles')`. */
export const DepartmentJobTitlesPage: LazyExoticComponent<() => ReactElement> =
  lazy(() => import('./pages/job-titles/index.js'));

export { departmentPageChildren, type DepartmentPage } from './routes.js';
export {
  DEPARTMENT_TAB_ACCESS,
  DEPARTMENT_TABS,
  DEPARTMENT_MODULE_ROUTE,
} from './routes.js';
export { DepartmentTabGate } from './components/department-frame.js';
export { useDepartmentTabAllowed } from './hooks/use-module-tabs.js';
