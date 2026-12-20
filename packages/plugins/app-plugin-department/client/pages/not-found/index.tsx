import type { ReactElement } from 'react';
import {
  DepartmentFrame,
  NotFoundView,
} from '@nocobase/app-plugin-department/client/page-kit';

/** An unknown address inside the module: the module frame around a not-found notice. */
export default function DepartmentNotFoundPage(): ReactElement {
  return (
    <DepartmentFrame>
      <NotFoundView />
    </DepartmentFrame>
  );
}
