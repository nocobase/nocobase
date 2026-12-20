import type { ReactElement } from 'react';
import { Navigate, useOutlet } from 'react-router';

import { tasksPath } from '../../paths.js';

/** `/approvals` opens "Waiting for me" (ui.md section 2); its pages render below. */
export default function ApprovalCenterLayout(): ReactElement {
  const outlet = useOutlet();
  return outlet ?? <Navigate replace to={tasksPath('pending')} />;
}
