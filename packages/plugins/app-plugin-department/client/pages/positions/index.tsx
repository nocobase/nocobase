import type { ReactElement } from 'react';
import {
  DepartmentFrame,
  PositionsView,
} from '@nocobase/app-plugin-department/client/page-kit';

/** Positions: every position with its current holders, enabled or not. */
export default function DepartmentPositionsPage(): ReactElement {
  return (
    <DepartmentFrame>
      <PositionsView />
    </DepartmentFrame>
  );
}
