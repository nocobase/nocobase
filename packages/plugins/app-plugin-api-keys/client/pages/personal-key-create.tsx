import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { PersonalKeyCreateContent } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-key-create';

/** Composes the personal key create page. */
export default function PersonalKeyCreatePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <PersonalKeyCreateContent t={t} />;
}
