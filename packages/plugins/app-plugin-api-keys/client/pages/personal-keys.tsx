import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { PersonalKeysContent } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';

export type { PersonalKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';

/** Composes the personal keys page. */
export default function PersonalKeysPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-api-keys');
  return <PersonalKeysContent t={t} i18n={i18n} />;
}
