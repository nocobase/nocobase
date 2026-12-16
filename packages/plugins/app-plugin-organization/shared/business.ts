/** The server binds each named source to exactly one business operation. */
export type DepartmentScenario = 'filter' | 'create' | 'transfer' | 'admin';

export interface DepartmentOptionsQuery {
  q?: string;
  recordId?: string;
  page?: number;
  pageSize?: number;
}

export interface DepartmentNamesQuery {
  ids: readonly string[];
  recordId?: string;
}

export interface DepartmentLabelData {
  id: string;
  name: string;
  /** Visible, contiguous path ending in this department. */
  path: string[];
  status: 'active' | 'revoked';
}

/** A label from `resolveNames`. */
export interface DepartmentNameData extends DepartmentLabelData {
  /**
   * Whether the source offers this department as a choice, the same check its write and filter routes apply.
   * `false` for a name it grants for display only, such as a revoked department or a former transfer target.
   */
  selectable?: boolean;
}

export interface DepartmentOption extends DepartmentLabelData {
  status: 'active';
  parentId: string | null;
  isMember: boolean;
  isMain: boolean;
}

export interface DepartmentOptionsResult {
  data: DepartmentOption[];
  meta: { revision: string; total: number; page: number; pageSize: number };
}

export interface DepartmentNamesResult {
  data: DepartmentNameData[];
  meta: { revision: string; total: number };
}

/** Omit the entire selection to clear it. An explicit empty list matches no rows. */
export interface DepartmentSelection {
  departmentIds: readonly string[];
  includeDescendants?: boolean;
}
