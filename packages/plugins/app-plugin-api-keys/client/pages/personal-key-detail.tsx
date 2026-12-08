import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { PersonalKeyDetailContent } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-key-detail';

/** Composes the personal key detail page. */
export default function PersonalKeyDetailPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <PersonalKeyDetailContent t={t} />;
}
