import { useCallback } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router';

import type { DepartmentTree } from '../../lib/api.js';

/** What the Departments & members page hands its drawers through `<Outlet context>`. */
export interface MembersOutletContext {
  /** Reloads the tree and the list after a drawer saved. */
  readonly reload: () => void;
  /** Selects a department in the tree, such as the one just added. */
  readonly select: (departmentId: string | null) => void;
  readonly tree: DepartmentTree | undefined;
  /** The department selected in the tree, `null` for Everyone. */
  readonly selectedDepartmentId: string | null;
  readonly canManage: boolean;
  /** The list page's own path, the parent of every drawer, whichever entry (System settings or a menu) opened it. */
  readonly listPath: string;
}

const NO_CONTEXT: MembersOutletContext = {
  reload: () => {},
  select: () => {},
  tree: undefined,
  selectedDepartmentId: null,
  canManage: false,
  listPath: '..',
};

export function useMembersContext(): MembersOutletContext {
  return useOutletContext<MembersOutletContext | undefined>() ?? NO_CONTEXT;
}

/**
 * Leaves a drawer for the list after saving: back to the page the drawer opened over, keeping the list's query, with
 * `changes` applied to it (such as the department just added).
 */
export function useBackToList(): (
  changes?: Record<string, string | null>,
) => void {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { listPath } = useMembersContext();
  return useCallback(
    (changes = {}) => {
      const params = new URLSearchParams(search);
      for (const [key, value] of Object.entries(changes))
        if (value === null) params.delete(key);
        else params.set(key, value);
      const query = params.toString();
      void navigate(
        { pathname: listPath, search: query ? `?${query}` : '' },
        { replace: true },
      );
    },
    [navigate, listPath, search],
  );
}
