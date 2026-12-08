import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { SystemKeyDetailContent } from '@nocobase/app-plugin-api-keys/client/page-parts/system-key-detail';

/** Composes the system key detail page. */
export default function SystemKeyDetailPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <SystemKeyDetailContent t={t} />;
}
