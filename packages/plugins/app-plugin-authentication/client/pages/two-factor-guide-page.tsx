import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { MethodGuideContent } from '@nocobase/app-plugin-authentication/client/page-parts/method-guide';

/** Composes the two-factor configuration guide. */
export default function TwoFactorGuidePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  return <MethodGuideContent method='twoFactor' t={t} />;
}
