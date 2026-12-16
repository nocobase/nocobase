/**
 * Department components and hooks for business screens, such as a contract list, form or transfer dialog. They read
 * the application-registered department sources (`/api/organization/departmentSources/{source}`) and nothing else:
 * no Organization settings page, settings hook or management route, and they need no Organization permission.
 */
export {
  DepartmentFilterTree,
  type DepartmentFilterTreeProps,
} from './department-filter-tree.js';
export {
  DepartmentSelect,
  type DepartmentSelectProps,
  type DepartmentSelectSingleProps,
  type DepartmentSelectMultipleProps,
} from './department-select.js';
export {
  DepartmentLabel,
  formatDepartmentLabel,
  type DepartmentLabelFormat,
  type DepartmentLabelProps,
} from './department-label.js';
export {
  toDepartmentSelection,
  useDepartmentFilter,
  useDepartmentNames,
  useDepartmentOptions,
  useDepartmentTree,
  useMyDepartments,
  type UseDepartmentOptionsOptions,
} from './hooks.js';
export { buildDepartmentTree } from './tree.js';
export type {
  DepartmentErrorKind,
  DepartmentFilterValue,
  DepartmentLabelData,
  DepartmentNameData,
  DepartmentOption,
  DepartmentQueryError,
  DepartmentQueryStatus,
  DepartmentSelection,
  DepartmentSourceOptions,
  DepartmentTreeNode,
  UseDepartmentFilterOptions,
  UseDepartmentFilterResult,
  UseDepartmentNamesResult,
  UseDepartmentOptionsResult,
  UseDepartmentTreeResult,
  UseMyDepartmentsResult,
} from './types.js';
