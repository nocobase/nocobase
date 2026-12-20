import type { ReactElement } from 'react';
import { ActionPanel } from '@nocobase/app-plugin-department/client/page-kit';

/** The panel of an action another plugin added to the member list (`actions/:actionKey`). */
export default function MemberActionPage(): ReactElement {
  return <ActionPanel />;
}
