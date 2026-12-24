import { useCan } from '@nocobase/app-plugin-authorization/client';

import { useContext } from 'react';

import { DEPARTMENT_ACCESS } from '../../shared/access.js';
import { WorkspaceContext } from './workspace.js';

export interface DepartmentAccess {
  /** The viewer may read departments, members and job titles (`department.read`). */
  readonly read: boolean;
  /** The viewer may change them (`department.manage`); without it, or in a read-only workspace, the pages are read-only. */
  readonly manage: boolean;
  /** The checks have not answered yet. */
  readonly loading: boolean;
}

export function useDepartmentAccess(): DepartmentAccess {
  const read = useCan(DEPARTMENT_ACCESS.read);
  const manage = useCan(DEPARTMENT_ACCESS.manage);
  const readOnly = useContext(WorkspaceContext)?.readOnly;
  return {
    read: read.can,
    manage: manage.can && !readOnly,
    loading: read.isPending || manage.isPending,
  };
}
