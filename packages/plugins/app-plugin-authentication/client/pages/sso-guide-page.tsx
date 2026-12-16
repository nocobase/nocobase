import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { SsoGuideContent } from '@nocobase/app-plugin-authentication/client/page-parts/sso-guide-page';

/** Composes the sso guide page. */
export default function SsoGuidePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  return <SsoGuideContent t={t} />;
}
