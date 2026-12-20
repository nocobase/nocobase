import type { ReactElement, ReactNode } from 'react';

import { DirectoryContext } from '../lib/directory-context.js';
import type { DepartmentDirectoryClient } from '../lib/directory.js';

/** Supplies the data the department components read below it; without one they read the plugin's HTTP API. */
export function DepartmentDirectoryProvider({
  client,
  children,
}: {
  readonly client: DepartmentDirectoryClient;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <DirectoryContext.Provider value={client}>
      {children}
    </DirectoryContext.Provider>
  );
}
