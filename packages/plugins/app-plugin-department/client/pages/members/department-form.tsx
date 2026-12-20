import type { ReactElement } from 'react';
import { DepartmentForm } from '@nocobase/app-plugin-department/client/page-kit';

/** Add department (`departments/new`) and Department details (`departments/:departmentId`). */
export default function DepartmentFormPage(): ReactElement {
  return <DepartmentForm />;
}
