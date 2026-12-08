import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { SystemKeysContent } from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';

export type { SystemKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';

/** Composes the system keys page. */
export default function SystemKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <SystemKeysContent t={t} />;
}
