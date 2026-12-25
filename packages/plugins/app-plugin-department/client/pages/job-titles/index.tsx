import type { ReactElement } from 'react';
import {
  DepartmentFrame,
  JobTitlesView,
} from '@nocobase/app-plugin-department/client/page-kit';

/** Job titles: every job title with its current holders, enabled or not. */
export default function DepartmentJobTitlesPage(): ReactElement {
  return (
    <DepartmentFrame>
      <JobTitlesView />
    </DepartmentFrame>
  );
}
