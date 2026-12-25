import type { ReactElement } from 'react';
import { AddMembers } from '@nocobase/app-plugin-department/client/page-kit';

/** Add members (`add`) to a department, with a job title and head mark per person. */
export default function AddMembersPage(): ReactElement {
  return <AddMembers />;
}
