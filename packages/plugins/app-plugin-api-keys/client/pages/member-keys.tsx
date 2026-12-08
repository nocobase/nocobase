import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { MemberKeysContent } from '@nocobase/app-plugin-api-keys/client/page-parts/member-keys';

/** Composes the member keys page. */
export default function MemberKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return <MemberKeysContent t={t} />;
}
