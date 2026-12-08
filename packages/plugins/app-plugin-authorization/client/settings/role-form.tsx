import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import { RoleFormContent } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

export type { RolesOutletContext } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

/** Composes the role form. */
export default function RoleForm(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  return <RoleFormContent t={t} />;
}
