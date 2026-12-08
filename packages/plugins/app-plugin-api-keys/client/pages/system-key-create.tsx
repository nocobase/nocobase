import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { SystemKeyCreateContent } from '@nocobase/app-plugin-api-keys/client/page-parts/system-key-create';

/** Composes the system key create page. */
export default function SystemKeyCreatePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <SystemKeyCreateContent t={t} />;
}
