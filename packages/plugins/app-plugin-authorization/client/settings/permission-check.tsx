import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { PermissionCheckContent } from '@nocobase/app-plugin-authorization/client/page-parts/permission-check';

/** Composes the permission check page. */
export default function PermissionCheckPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  return <PermissionCheckContent t={t} />;
}
