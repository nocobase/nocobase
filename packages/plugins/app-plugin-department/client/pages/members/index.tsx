import type { ReactElement } from 'react';
import {
  DepartmentFrame,
  MembersView,
} from '@nocobase/app-plugin-department/client/page-kit';

/** Departments & members: the department tree beside the people of the selection, a department bar on a phone. */
export default function DepartmentMembersPage(): ReactElement {
  return (
    <DepartmentFrame>
      <MembersView />
    </DepartmentFrame>
  );
}
