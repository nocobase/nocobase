import { DemoSignInContent } from '@nocobase/app-plugin-demo-mode/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Compose the DemoSignInPage route. */
export default function DemoSignInPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-demo-mode');
  return <DemoSignInContent t={t} />;
}
