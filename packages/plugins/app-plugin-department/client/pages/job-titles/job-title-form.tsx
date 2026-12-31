import type { ReactElement } from 'react';
import { JobTitleForm } from '@nocobase/app-plugin-department/client/page-kit';

/** Add job title (`new`) and Edit job title (`:jobTitleId`), as a dialog. */
export default function JobTitleFormPage(): ReactElement {
  return <JobTitleForm />;
}
