import type { ReactElement } from 'react';
import { SourceForm } from '@nocobase/app-plugin-user-sync/client/page-kit';

/** Add sync source (`new`) and Edit sync source (`:sourceId`), as a drawer. */
export default function UserSyncSourceFormPage(): ReactElement {
  return <SourceForm />;
}
