import type { ReactElement } from 'react';
import { MemberEditor } from '@nocobase/app-plugin-department/client/page-kit';

/** Edit one person's departments (`users/:userId`), with the sections other plugins add. */
export default function MemberEditorPage(): ReactElement {
  return <MemberEditor />;
}
