import { PluginsContent } from '@nocobase/app-plugin-foundation/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Compose the PluginsPage route. */
export default function PluginsPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-foundation');
  return <PluginsContent t={t} locale={i18n.language} />;
}
