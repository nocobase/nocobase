import type { ReactElement, ReactNode } from 'react';

import {
  WorkspaceContext,
  type DepartmentWorkspace,
} from '../lib/workspace.js';
import { DepartmentDirectoryProvider } from './department-directory-provider.js';

/** Shows the department pages below it over another source, read-only or with their saving taken over. */
export function DepartmentWorkspaceProvider({
  value,
  children,
}: {
  readonly value: DepartmentWorkspace;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <WorkspaceContext.Provider value={value}>
      <DepartmentDirectoryProvider client={value.directory}>
        {children}
      </DepartmentDirectoryProvider>
    </WorkspaceContext.Provider>
  );
}
