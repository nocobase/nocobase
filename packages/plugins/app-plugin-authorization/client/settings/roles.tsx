import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { RolesContent } from '@nocobase/app-plugin-authorization/client/page-parts/roles';

/** Composes the roles page. */
export default function RolesPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-authorization');
  return <RolesContent t={t} i18n={i18n} />;
}
