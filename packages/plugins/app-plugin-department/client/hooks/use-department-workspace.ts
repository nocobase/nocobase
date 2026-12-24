import { useContext, useMemo, useState } from 'react';

import { useDepartmentApi } from '../lib/api.js';
import { useDepartmentDirectory } from '../lib/directory-context.js';
import {
  WorkspaceContext,
  type DepartmentEditorSession,
  type DepartmentEditorTarget,
  type DepartmentWorkspace,
} from '../lib/workspace.js';

/** The workspace of the nearest `DepartmentWorkspaceProvider`, or the application's current directory. */
export function useDepartmentWorkspace(): DepartmentWorkspace {
  const supplied = useContext(WorkspaceContext);
  const api = useDepartmentApi();
  const directory = useDepartmentDirectory();
  return useMemo(
    () => supplied ?? { api, directory, readOnly: false },
    [supplied, api, directory],
  );
}

/** The session of an editor that has loaded its object, opened once for as long as the editor stays mounted. */
export function useEditorSession(
  target: DepartmentEditorTarget | undefined,
): DepartmentEditorSession | undefined {
  const editors = useContext(WorkspaceContext)?.editors;
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [session] = useState(() =>
    target ? editors?.open(target) : undefined,
  );
  return session;
}
