import type {
  DepartmentNameData,
  DepartmentOption,
  DepartmentSelection,
} from '../../shared/business.js';

export type {
  DepartmentLabelData,
  DepartmentNameData,
  DepartmentOption,
  DepartmentSelection,
} from '../../shared/business.js';

/**
 * Why a department read failed, from the response's status and `reason`:
 *
 * - `unauthenticated` (401): the session ended; the application asks the user to sign in.
 * - `forbidden` (403): the user may not use this source, including an unknown source. Earlier results are cleared and
 *   nothing is retried until the user changes or reloads.
 * - `invalid` (400): the request itself is wrong, such as an ID that is not a UUID; fix the caller.
 * - `busy` (409 `ORGANIZATION_BUSY`) and `failed` (network or server errors): offer a retry.
 */
export type DepartmentErrorKind =
  'unauthenticated' | 'forbidden' | 'invalid' | 'busy' | 'failed';

export interface DepartmentQueryError {
  readonly kind: DepartmentErrorKind;
  readonly status?: number;
  readonly reason?: string;
  readonly cause: unknown;
}

/** `idle` while a hook is disabled; `error` keeps the last data only for retryable failures. */
export type DepartmentQueryStatus = 'idle' | 'loading' | 'success' | 'error';

/** Where the requests go: an application-registered source, optionally for one business record. */
export interface DepartmentSourceOptions {
  /** A record-specific source, such as the contract being transferred. Sent as untrusted input. */
  readonly recordId?: string;
  /** Pass `false` to send nothing, such as while a dialog is closed. Defaults to `true`. */
  readonly enabled?: boolean;
}

/** One department in a tree assembled from all option pages. */
export interface DepartmentTreeNode {
  readonly department: DepartmentOption;
  /** Zero for roots, including a department whose parent is hidden from this user. */
  readonly depth: number;
  readonly children: readonly DepartmentTreeNode[];
}

/**
 * What a list filter holds. An empty `departmentIds` means no department filter; `includeDescendants` is kept as the
 * user's preference while nothing is selected.
 */
export interface DepartmentFilterValue {
  readonly departmentIds: readonly string[];
  readonly includeDescendants: boolean;
}

export interface UseDepartmentTreeResult {
  readonly status: DepartmentQueryStatus;
  readonly roots: readonly DepartmentTreeNode[];
  readonly nodes: ReadonlyMap<string, DepartmentTreeNode>;
  /** Every option in response order. */
  readonly departments: readonly DepartmentOption[];
  readonly revision: string | undefined;
  readonly error: DepartmentQueryError | null;
  /**
   * The previous result is shown while a new answer is on its way, such as a background revalidation or a list
   * opened again. Do not take it for what the source offers now until this is `false`.
   */
  readonly isRefreshing: boolean;
  /** Reloads every list and name of this source and record. */
  readonly reload: () => void;
}

export interface UseDepartmentOptionsResult {
  readonly status: DepartmentQueryStatus;
  /** The loaded pages for the current search, in response order. */
  readonly options: readonly DepartmentOption[];
  readonly total: number;
  readonly hasMore: boolean;
  readonly isLoadingMore: boolean;
  readonly loadMore: () => void;
  readonly revision: string | undefined;
  readonly error: DepartmentQueryError | null;
  readonly isRefreshing: boolean;
  readonly reload: () => void;
}

export interface UseMyDepartmentsResult {
  readonly status: DepartmentQueryStatus;
  /** The current user's active assignments the source offers, primary first. */
  readonly departments: readonly DepartmentOption[];
  /** The primary assignment when the source offers it. */
  readonly main: DepartmentOption | undefined;
  readonly error: DepartmentQueryError | null;
  readonly reload: () => void;
}

export interface UseDepartmentNamesResult {
  readonly status: DepartmentQueryStatus;
  /** Labels found so far, by ID. `selectable` tells a choice the source offers from a name granted for display only. */
  readonly labels: ReadonlyMap<string, DepartmentNameData>;
  /**
   * `undefined` while the ID is loading, `null` when it is missing, hidden or failed to load (the same neutral
   * placeholder for each), otherwise its label.
   */
  readonly get: (id: string) => DepartmentNameData | null | undefined;
  readonly error: DepartmentQueryError | null;
  readonly reload: () => void;
}

export interface UseDepartmentFilterOptions {
  /** Controlled value. Pair with `onChange`. */
  readonly value?: DepartmentFilterValue;
  readonly defaultValue?: Partial<DepartmentFilterValue>;
  /** Called with the new value and the selection to send, `undefined` when cleared. */
  readonly onChange?: (
    value: DepartmentFilterValue,
    selection: DepartmentSelection | undefined,
  ) => void;
}

export interface UseDepartmentFilterResult {
  readonly value: DepartmentFilterValue;
  /** Send this to the business list route; `undefined` when nothing is selected, never an empty list. */
  readonly selection: DepartmentSelection | undefined;
  readonly departmentIds: readonly string[];
  readonly includeDescendants: boolean;
  readonly isActive: boolean;
  readonly setValue: (value: DepartmentFilterValue) => void;
  /** An empty list clears the department filter. */
  readonly setDepartmentIds: (ids: readonly string[]) => void;
  readonly setIncludeDescendants: (includeDescendants: boolean) => void;
  /** Selects one department, or toggles it in a multiple selection. */
  readonly toggle: (id: string, multiple?: boolean) => void;
  /** Removes the department filter and keeps the sub-department preference. */
  readonly clear: () => void;
}
