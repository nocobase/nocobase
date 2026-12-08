import type { ReactElement } from 'react';

import { RoleFormContent } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

export type { RolesOutletContext } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

/** Composes the role form. */
export default function RoleForm(): ReactElement {
  return <RoleFormContent />;
}
