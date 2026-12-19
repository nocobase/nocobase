import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { MethodGuideContent } from '@nocobase/app-plugin-authentication/client/page-parts/method-guide';

/** Composes the passkey configuration guide. */
export default function PasskeyGuidePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  return <MethodGuideContent method='passkey' t={t} />;
}
