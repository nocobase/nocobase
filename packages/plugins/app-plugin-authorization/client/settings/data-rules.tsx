import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { DataRulesContent } from '@nocobase/app-plugin-authorization/client/page-parts/data-rules';

/** Composes the data rules page. */
export default function DataRulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  return <DataRulesContent t={t} />;
}
