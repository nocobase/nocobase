import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { KeyRulesContent } from '@nocobase/app-plugin-api-keys/client/page-parts/key-rules';

/** Composes the key rules page. */
export default function KeyRulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <KeyRulesContent t={t} />;
}
