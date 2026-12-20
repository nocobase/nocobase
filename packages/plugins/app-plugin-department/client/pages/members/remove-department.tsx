import type { ReactElement } from 'react';
import { RemoveDepartment } from '@nocobase/app-plugin-department/client/page-kit';

/** Delete a department (`departments/:departmentId/remove`): where its members and records go. */
export default function RemoveDepartmentPage(): ReactElement {
  return <RemoveDepartment />;
}
